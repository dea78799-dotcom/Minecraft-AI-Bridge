const MAX_AGE = 30_000;
const MAX_FUTURE_SKEW = 5_000;
const ACTIONS = new Set(["look_at", "move_to_safe_position", "interact_with_block", "stop"]);
const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const exact = (v, keys) => record(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
const id = (v) => typeof v === "string" && v.length > 0 && v.length <= 128 && /^[A-Za-z0-9._:-]+$/.test(v);
const position = (v) => exact(v, ["x", "y", "z"]) && ["x", "y", "z"].every((k) => Number.isFinite(v[k]));
const distance = (a, b) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
const deny = (reason) => ({ allowed: false, requires_confirmation: false, reason });

function checkAction(action, parameters, playerPosition) {
  if (action === "stop") return parameters === undefined || exact(parameters, []) ? { ok: true, normalized: { action, parameters: {} } } : { reason: "stop_does_not_accept_parameters" };
  if (action === "look_at") {
    if (!exact(parameters, ["target"]) || !position(parameters.target)) return { reason: "invalid_look_target" };
    if (position(playerPosition) && distance(playerPosition, parameters.target) > 64) return { reason: "look_target_out_of_range" };
    return { ok: true, normalized: { action, parameters: { target: { ...parameters.target } } } };
  }
  if (action === "move_to_safe_position") {
    if (!exact(parameters, ["position"]) || !position(parameters.position)) return { reason: "invalid_move_position" };
    if (!position(playerPosition)) return { reason: "player_position_required" };
    if (distance(playerPosition, parameters.position) > 8) return { reason: "move_exceeds_eight_block_limit" };
    return { ok: true, normalized: { action, parameters: { position: { ...parameters.position } } } };
  }
  if (action === "interact_with_block") {
    if (!exact(parameters, ["position"]) || !exact(parameters.position, ["x", "y", "z"]) || !["x", "y", "z"].every((k) => Number.isInteger(parameters.position[k]))) return { reason: "invalid_block_position" };
    if (!position(playerPosition) || distance(playerPosition, parameters.position) > 6) return { reason: "block_out_of_range_or_player_position_missing" };
    return { ok: true, normalized: { action, parameters: { position: { ...parameters.position } } } };
  }
  return { reason: "unsupported_action" };
}

export function evaluateActionProposal({ proposal, autonomyLevel = 0, playerPosition, approvedProposalId, now = Date.now() } = {}) {
  if (!Number.isInteger(autonomyLevel) || autonomyLevel < 0 || autonomyLevel > 3) return deny("invalid_autonomy_level");
  if (!record(proposal) || !exact(proposal, ["protocol_version", "message_id", "session_id", "sent_at", "type", "payload"]) ||
      proposal.protocol_version !== "0.1" || proposal.type !== "action_proposal" || !id(proposal.message_id) ||
      !id(proposal.session_id) || typeof proposal.sent_at !== "string") return deny("invalid_proposal_envelope");
  const timestamp = Date.parse(proposal.sent_at);
  if (!Number.isFinite(timestamp) || timestamp < now - MAX_AGE || timestamp > now + MAX_FUTURE_SKEW) return deny("proposal_expired_or_timestamp_invalid");
  const p = proposal.payload;
  if ((!exact(p, ["proposal_id", "action", "requires_confirmation"]) && !exact(p, ["proposal_id", "action", "parameters", "requires_confirmation"])) ||
      !id(p.proposal_id) || !ACTIONS.has(p.action) || typeof p.requires_confirmation !== "boolean") return deny("invalid_proposal_payload");
  const checked = checkAction(p.action, p.parameters, playerPosition);
  if (!checked.ok) return deny(checked.reason);
  if (p.action === "stop") return { allowed: true, requires_confirmation: false, reason: "stop_signal_always_permitted", normalized: checked.normalized };
  if (autonomyLevel < 2) return deny("autonomy_level_does_not_allow_actions");
  if (autonomyLevel === 2 || p.action === "interact_with_block") {
    if (approvedProposalId !== p.proposal_id) return { allowed: false, requires_confirmation: true, reason: "player_confirmation_required", proposal_id: p.proposal_id, normalized: checked.normalized };
  }
  return { allowed: true, requires_confirmation: false, reason: "allowed_by_bounded_policy", normalized: checked.normalized };
}
