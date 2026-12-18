import test from "node:test";
import assert from "node:assert/strict";
import { createApprovalManager, fingerprintActionProposal } from "./approval-manager.mjs";

function makeProposal({ sessionId = "session-1", proposalId = "proposal-1", action = "look_at", parameters = { target: { x: 1, y: 64, z: 1 } } } = {}) {
  return {
    protocol_version: "0.1", message_id: "message-1", session_id: sessionId,
    sent_at: "2026-12-18T00:00:00.000Z", type: "action_proposal",
    payload: { proposal_id: proposalId, action, parameters, requires_confirmation: true }
  };
}

test("only explicit confirmation creates a consumable one-time approval", () => {
  const manager = createApprovalManager();
  const proposal = makeProposal();
  const request = manager.requestApproval(proposal);
  assert.equal(request.created, true);
  assert.equal(manager.consumeApproval({ approvalId: request.requestId, proposal }), null);
  const confirmed = manager.confirmApproval(request.requestId);
  assert.equal(confirmed.confirmed, true);
  assert.equal(manager.consumeApproval({ approvalId: confirmed.approvalId, proposal }), "proposal-1");
  assert.equal(manager.consumeApproval({ approvalId: confirmed.approvalId, proposal }), null);
  assert.equal(manager.pendingCount, 0);
});

test("approval cannot be reused for another session or changed action", () => {
  const manager = createApprovalManager();
  const proposal = makeProposal();
  const request = manager.requestApproval(proposal);
  const grant = manager.confirmApproval(request.requestId);
  assert.equal(manager.consumeApproval({ approvalId: grant.approvalId, proposal: makeProposal({ sessionId: "session-2" }) }), null);
  assert.equal(manager.consumeApproval({ approvalId: grant.approvalId, proposal: makeProposal({ action: "move_to_safe_position", parameters: { position: { x: 1, y: 64, z: 1 } } }) }), null);
  assert.equal(manager.activeApprovalCount, 1);
});

test("expired requests and approvals are rejected", () => {
  let clock = 1_000;
  const manager = createApprovalManager({ ttlMs: 500, now: () => clock });
  const proposal = makeProposal();
  const request = manager.requestApproval(proposal);
  clock = 1_500;
  assert.equal(manager.confirmApproval(request.requestId).confirmed, false);
  assert.equal(manager.pendingCount, 0);
  const next = manager.requestApproval(proposal);
  const grant = manager.confirmApproval(next.requestId);
  clock = 2_000;
  assert.equal(manager.consumeApproval({ approvalId: grant.approvalId, proposal }), null);
});

test("player rejection and individual revocation invalidate entries", () => {
  const manager = createApprovalManager();
  const rejected = manager.requestApproval(makeProposal({ proposalId: "p-reject" }));
  assert.equal(manager.rejectApproval(rejected.requestId), true);
  assert.equal(manager.confirmApproval(rejected.requestId).confirmed, false);
  const accepted = manager.requestApproval(makeProposal({ proposalId: "p-accept" }));
  const grant = manager.confirmApproval(accepted.requestId);
  assert.equal(manager.revokeApproval(grant.approvalId), true);
  assert.equal(manager.revokeApproval(grant.approvalId), false);
  assert.equal(manager.pendingCount, 0);
});

test("session revocation clears both pending requests and active grants", () => {
  const manager = createApprovalManager();
  manager.requestApproval(makeProposal({ proposalId: "pending" }));
  const request = manager.requestApproval(makeProposal({ proposalId: "approved" }));
  const grant = manager.confirmApproval(request.requestId);
  assert.equal(manager.revokeSession("session-1"), 2);
  assert.equal(manager.consumeApproval({ approvalId: grant.approvalId, proposal: makeProposal({ proposalId: "approved" }) }), null);
  assert.equal(manager.pendingCount, 0);
});

test("capacity is bounded and expired entries are pruned before admission", () => {
  let clock = 0;
  const manager = createApprovalManager({ ttlMs: 10, maxPending: 1, now: () => clock });
  assert.equal(manager.requestApproval(makeProposal()).created, true);
  assert.equal(manager.requestApproval(makeProposal({ proposalId: "p-2" })).reason, "approval_capacity_reached");
  clock = 10;
  assert.equal(manager.requestApproval(makeProposal({ proposalId: "p-3" })).created, true);
  assert.equal(manager.pendingRequestCount, 1);
});

test("invalid configuration and malformed proposal identity are rejected", () => {
  assert.throws(() => createApprovalManager({ ttlMs: 0 }), RangeError);
  assert.throws(() => createApprovalManager({ maxPending: 0 }), RangeError);
  assert.throws(() => fingerprintActionProposal({ session_id: "bad id", payload: {} }), TypeError);
});

test("fingerprint is deterministic for the same proposal", () => {
  const proposal = makeProposal();
  assert.equal(fingerprintActionProposal(proposal), fingerprintActionProposal(proposal));
});
