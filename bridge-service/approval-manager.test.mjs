import test from "node:test";
import assert from "node:assert/strict";
import { createApprovalManager, fingerprintActionProposal } from "./approval-manager.mjs";

function makeProposal({ sessionId = "session-1", proposalId = "proposal-1", action = "look_at", parameters = { target: { x: 1, y: 64, z: 1 } } } = {}) {
  return {
    protocol_version: "0.1",
    message_id: "message-1",
    session_id: sessionId,
    sent_at: "2026-12-18T00:00:00.000Z",
    type: "action_proposal",
    payload: { proposal_id: proposalId, action, parameters, requires_confirmation: true }
  };
}

test("approval is bound to exact session and action proposal and consumed once", () => {
  const manager = createApprovalManager();
  const proposal = makeProposal();
  const requested = manager.requestApproval(proposal);
  assert.equal(requested.created, true);
  assert.equal(manager.consumeApproval({ approvalId: requested.approvalId, proposal }), "proposal-1");
  assert.equal(manager.consumeApproval({ approvalId: requested.approvalId, proposal }), null);
  assert.equal(manager.pendingCount, 0);
});

test("approval cannot be reused for a different session or changed action", () => {
  const manager = createApprovalManager();
  const proposal = makeProposal();
  const request = manager.requestApproval(proposal);
  assert.equal(manager.consumeApproval({ approvalId: request.approvalId, proposal: makeProposal({ sessionId: "session-2" }) }), null);
  assert.equal(manager.consumeApproval({ approvalId: request.approvalId, proposal: makeProposal({ action: "move_to_safe_position", parameters: { position: { x: 1, y: 64, z: 1 } } }) }), null);
  assert.equal(manager.pendingCount, 1);
});

test("expired approval is rejected and removed", () => {
  let clock = 1_000;
  const manager = createApprovalManager({ ttlMs: 500, now: () => clock });
  const proposal = makeProposal();
  const request = manager.requestApproval(proposal);
  clock = 1_500;
  assert.equal(manager.consumeApproval({ approvalId: request.approvalId, proposal }), null);
  assert.equal(manager.pendingCount, 0);
});

test("approval can be revoked individually or by session", () => {
  const manager = createApprovalManager();
  const a = manager.requestApproval(makeProposal({ proposalId: "p-a" }));
  const b = manager.requestApproval(makeProposal({ proposalId: "p-b" }));
  assert.equal(manager.revokeApproval(a.approvalId), true);
  assert.equal(manager.revokeApproval(a.approvalId), false);
  assert.equal(manager.revokeSession("session-1"), 1);
  assert.equal(manager.pendingCount, 0);
  assert.equal(manager.consumeApproval({ approvalId: b.approvalId, proposal: makeProposal({ proposalId: "p-b" }) }), null);
});

test("capacity is bounded and expired entries are pruned before admission", () => {
  let clock = 0;
  const manager = createApprovalManager({ ttlMs: 10, maxPending: 1, now: () => clock });
  assert.equal(manager.requestApproval(makeProposal()).created, true);
  assert.equal(manager.requestApproval(makeProposal({ proposalId: "p-2" })).reason, "pending_approval_capacity_reached");
  clock = 10;
  assert.equal(manager.requestApproval(makeProposal({ proposalId: "p-3" })).created, true);
  assert.equal(manager.pendingCount, 1);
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
