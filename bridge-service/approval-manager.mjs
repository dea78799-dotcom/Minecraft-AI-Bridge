import { createHash, randomUUID } from "node:crypto";

const ID_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;
const DEFAULT_TTL_MS = 20_000;
const DEFAULT_MAX_PENDING = 100;

function validId(value) {
  return typeof value === "string" && ID_PATTERN.test(value);
}

export function fingerprintActionProposal(proposal) {
  if (!proposal || typeof proposal !== "object" || Array.isArray(proposal) ||
      !validId(proposal.session_id) || !proposal.payload ||
      typeof proposal.payload !== "object" || Array.isArray(proposal.payload) ||
      !validId(proposal.payload.proposal_id) ||
      typeof proposal.payload.action !== "string") {
    throw new TypeError("invalid_proposal_identity");
  }

  const identity = {
    session_id: proposal.session_id,
    proposal_id: proposal.payload.proposal_id,
    action: proposal.payload.action,
    parameters: proposal.payload.parameters ?? {}
  };
  return createHash("sha256").update(JSON.stringify(identity)).digest("hex");
}

export function createApprovalManager({
  ttlMs = DEFAULT_TTL_MS,
  maxPending = DEFAULT_MAX_PENDING,
  now = Date.now
} = {}) {
  if (!Number.isInteger(ttlMs) || ttlMs < 1 || ttlMs > 120_000) {
    throw new RangeError("ttlMs_must_be_between_1_and_120000");
  }
  if (!Number.isInteger(maxPending) || maxPending < 1 || maxPending > 10_000) {
    throw new RangeError("maxPending_must_be_between_1_and_10000");
  }
  if (typeof now !== "function") throw new TypeError("now_must_be_a_function");

  const approvals = new Map();

  function pruneExpired() {
    const timestamp = now();
    for (const [approvalId, entry] of approvals) {
      if (entry.expiresAt <= timestamp) approvals.delete(approvalId);
    }
  }

  function requestApproval(proposal) {
    pruneExpired();
    const fingerprint = fingerprintActionProposal(proposal);
    if (approvals.size >= maxPending) {
      return { created: false, reason: "pending_approval_capacity_reached" };
    }

    const approvalId = randomUUID();
    const entry = {
      approvalId,
      sessionId: proposal.session_id,
      proposalId: proposal.payload.proposal_id,
      fingerprint,
      createdAt: now(),
      expiresAt: now() + ttlMs
    };
    approvals.set(approvalId, entry);
    return {
      created: true,
      approvalId,
      proposalId: entry.proposalId,
      expiresAt: entry.expiresAt
    };
  }

  function consumeApproval({ approvalId, proposal } = {}) {
    if (!validId(approvalId) && typeof approvalId !== "string") return null;
    pruneExpired();
    const entry = approvals.get(approvalId);
    if (!entry) return null;

    let fingerprint;
    try {
      fingerprint = fingerprintActionProposal(proposal);
    } catch {
      return null;
    }
    if (entry.sessionId !== proposal.session_id ||
        entry.proposalId !== proposal.payload.proposal_id ||
        entry.fingerprint !== fingerprint) return null;

    approvals.delete(approvalId);
    return entry.proposalId;
  }

  function revokeApproval(approvalId) {
    return approvals.delete(approvalId);
  }

  function revokeSession(sessionId) {
    let revoked = 0;
    for (const [approvalId, entry] of approvals) {
      if (entry.sessionId === sessionId) {
        approvals.delete(approvalId);
        revoked++;
      }
    }
    return revoked;
  }

  return Object.freeze({
    requestApproval,
    consumeApproval,
    revokeApproval,
    revokeSession,
    get pendingCount() {
      pruneExpired();
      return approvals.size;
    }
  });
}
