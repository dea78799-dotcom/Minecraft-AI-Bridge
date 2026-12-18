import test from "node:test";
import assert from "node:assert/strict";
import { evaluateActionProposal } from "./policy-engine.mjs";
const now = Date.parse("2026-12-18T00:00:00.000Z");
const playerPosition = { x: 0, y: 64, z: 0 };
function proposal(action, parameters, extra = {}) {
  return { protocol_version: "0.1", message_id: "message-1", session_id: "session-1", sent_at: new Date(now).toISOString(), type: "action_proposal",
    payload: { proposal_id: "proposal-1", action, ...(parameters === undefined ? {} : { parameters }), requires_confirmation: false, ...extra } };
}
const evaluate = (p, options = {}) => evaluateActionProposal({ proposal: p, playerPosition, now, ...options });
test("levels 0 and 1 deny gameplay actions", () => { for (const autonomyLevel of [0,1]) assert.equal(evaluate(proposal("look_at",{target:{x:1,y:64,z:1}}),{autonomyLevel}).allowed,false); });
test("level 2 requires matching player approval", () => { const p=proposal("look_at",{target:{x:1,y:64,z:1}}); assert.equal(evaluate(p,{autonomyLevel:2}).requires_confirmation,true); assert.equal(evaluate(p,{autonomyLevel:2,approvedProposalId:"proposal-1"}).allowed,true); });
test("level 3 permits bounded look and move proposals", () => { assert.equal(evaluate(proposal("look_at",{target:{x:20,y:64,z:0}}),{autonomyLevel:3}).allowed,true); assert.equal(evaluate(proposal("move_to_safe_position",{position:{x:8,y:64,z:0}}),{autonomyLevel:3}).allowed,true); });
test("movement beyond eight blocks is denied", () => { assert.equal(evaluate(proposal("move_to_safe_position",{position:{x:8.01,y:64,z:0}}),{autonomyLevel:3}).reason,"move_exceeds_eight_block_limit"); });
test("block interaction always requires explicit approval", () => { const p=proposal("interact_with_block",{position:{x:1,y:64,z:1}}); assert.equal(evaluate(p,{autonomyLevel:3}).requires_confirmation,true); assert.equal(evaluate(p,{autonomyLevel:3,approvedProposalId:"proposal-1"}).allowed,true); });
test("stop is permitted at every autonomy level", () => { for (const autonomyLevel of [0,1,2,3]) assert.equal(evaluate(proposal("stop"),{autonomyLevel}).allowed,true); });
test("stale and future proposals are denied", () => { const a=proposal("stop"); a.sent_at=new Date(now-30001).toISOString(); assert.equal(evaluate(a).reason,"proposal_expired_or_timestamp_invalid"); const b=proposal("stop"); b.sent_at=new Date(now+5001).toISOString(); assert.equal(evaluate(b).reason,"proposal_expired_or_timestamp_invalid"); });
test("unknown fields and malformed coordinates are denied", () => { assert.equal(evaluate(proposal("look_at",{target:{x:1,y:64,z:1},extra:true}),{autonomyLevel:3}).reason,"invalid_look_target"); assert.equal(evaluate(proposal("look_at",{target:{x:NaN,y:64,z:1}}),{autonomyLevel:3}).reason,"invalid_look_target"); });
test("invalid autonomy levels and unsupported actions are denied", () => { assert.equal(evaluate(proposal("stop"),{autonomyLevel:4}).reason,"invalid_autonomy_level"); assert.equal(evaluate(proposal("run_command"),{autonomyLevel:3}).reason,"invalid_proposal_payload"); });
test("block interaction requires integer coordinates and a nearby player", () => { assert.equal(evaluate(proposal("interact_with_block",{position:{x:1.2,y:64,z:1}}),{autonomyLevel:3}).reason,"invalid_block_position"); assert.equal(evaluate(proposal("interact_with_block",{position:{x:7,y:64,z:0}}),{autonomyLevel:3}).reason,"block_out_of_range_or_player_position_missing"); });
