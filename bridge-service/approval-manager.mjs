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
      !validId(proposal.payload.proposal_id) || typeof proposal.payload.action !== "string") {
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

export function createApprovalManager({ ttlMs = DEFAULT_TTL_MS, maxPending = DEFAULT_MAX_PENDING, now = Date.now } = {}) {
  if (!Number.isInteger(ttlMs) || ttlMs < 1 || ttlMs > 120_000) throw new RangeError("ttlMs_must_be_between_1_and_120000");
  if (!Number.isInteger(maxPending) || maxPending < 1 || maxPending > 10_000) throw new RangeError("maxPending_must_be_between_1_and_10000");
  if (typeof now !== "function") throw new TypeError("now_must_be_a_function");

  const requests = new Map();
  const approvals = new Map();

  function pruneExpired() {
    const timestamp = now();
    for (const [id, item] of requests) if (item.expiresAt <= timestamp) requests.delete(id);
    for (const [id, item] of approvals) if (item.expiresAt <= timestamp) approvals.delete(id);
  }

  function requestApproval(proposal) {
    pruneExpired();
    const fingerprint = fingerprintActionProposal(proposal);
    if (requests.size + approvals.size >= maxPending) return { created: false, reason: "approval_capacity_reached" };
    const requestId = randomUUID();
    const createdAt = now();
    requests.set(requestId, {
      requestId,
      sessionId: proposal.session_id,
      proposalId: proposal.payload.proposal_id,
      fingerprint,
      createdAt,
      expiresAt: createdAt + ttlMs
    });
    return { created: true, requestId, proposalId: proposal.payload.proposal_id, expiresAt: createdAt + ttlMs };
  }

  function confirmApproval(requestId) {
    pruneExpired();
    const request = requests.get(requestId);
    if (!request) return { confirmed: false, reason: "request_missing_expired_or_already_decided" };
    requests.delete(requestId);
    const approvalId = randomUUID();
    approvals.set(approvalId, {
      approvalId,
      sessionId: request.sessionId,
      proposalId: request.proposalId,
      fingerprint: request.fingerprint,
      createdAt: now(),
      expiresAt: request.expiresAt
    });
    return { confirmed: true, approvalId, proposalId: request.proposalId, expiresAt: request.expiresAt };
  }

  function rejectApproval(requestId) {
    pruneExpired();
    return requests.delete(requestId);
  }

  function consumeApproval({ approvalId, proposal } = {}) {
    if (typeof approvalId !== "string" || !/^[0-9a-f-]{36}$/i.test(approvalId)) return null;
    pruneExpired();
    const entry = approvals.get(approvalId);
    if (!entry) return null;
    let fingerprint;
    try { fingerprint = fingerprintActionProposal(proposal); } catch { return null; }
    if (entry.sessionId !== proposal.session_id || entry.proposalId !== proposal.payload.proposal_id || entry.fingerprint !== fingerprint) return null;
    approvals.delete(approvalId);
    return entry.proposalId;
  }

  function revokeApproval(approvalId) {
    return approvals.delete(approvalId);
  }

  function revokeSession(sessionId) {
    let revoked = 0;
    for (const [requestId, item] of requests) {
      if (item.sessionId === sessionId) { requests.delete(requestId); revoked++; }
    }
    for (const [approvalId, item] of approvals) {
      if (item.sessionId === sessionId) { approvals.delete(approvalId); revoked++; }
    }
    return revoked;
  }

  return Object.freeze({
    requestApproval,
    confirmApproval,
    rejectApproval,
    consumeApproval,
    revokeApproval,
    revokeSession,
    get pendingRequestCount() { pruneExpired(); return requests.size; },
    get activeApprovalCount() { pruneExpired(); return approvals.size; },
    get pendingCount() { pruneExpired(); return requests.size + approvals.size; }
  });
}
