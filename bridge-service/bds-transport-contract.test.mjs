import test from "node:test";
import assert from "node:assert/strict";
import { sendBdsObservation } from "./bds-transport-contract.mjs";

const TOKEN = "test-bds-secret-token-that-is-long-enough";
const ENDPOINT = "https://bridge.example.test/v1/observations";
const OBSERVATION = {
  protocol_version: "0.1",
  message_id: "bds-contract-001",
  session_id: "bds-contract-session",
  sent_at: "2026-12-18T00:00:00.000Z",
  type: "observation",
  payload: {
    dimension: "minecraft:overworld",
    player_position: { x: 0, y: 64, z: 0 },
    nearby_entities: []
  }
};

function base(overrides = {}) {
  return {
    endpoint: ENDPOINT,
    observation: OBSERVATION,
    getSecret: async (name) => {
      assert.equal(name, "bridge-token");
      return TOKEN;
    },
    allowedHosts: ["bridge.example.test"],
    request: async () => ({ status: 202 }),
    sleep: async () => {},
    ...overrides
  };
}

test("contract uses a server-side secret provider and allowlisted HTTPS destination", async () => {
  let captured;
  const result = await sendBdsObservation(base({
    request: async (url, options) => {
      captured = { url: url.href, options };
      return { status: 202 };
    }
  }));

  assert.deepEqual(result, { accepted: true, status: 202, attempts: 1 });
  assert.equal(captured.url, ENDPOINT);
  assert.equal(captured.options.headers.authorization, `Bearer ${TOKEN}`);
  assert.equal(captured.options.method, "POST");
  assert.ok(captured.options.signal);
});

test("contract rejects HTTP, unlisted hosts, path tricks, and URL credentials", async () => {
  await assert.rejects(sendBdsObservation(base({ endpoint: "http://bridge.example.test/v1/observations" })), /HTTPS/);
  await assert.rejects(sendBdsObservation(base({ endpoint: "https://evil.example/v1/observations" })), /not allowlisted/);
  await assert.rejects(sendBdsObservation(base({ endpoint: "https://bridge.example.test/other/v1/observations" })), /exactly/);
  await assert.rejects(sendBdsObservation(base({ endpoint: "https://user:pass@bridge.example.test/v1/observations" })), /credentials/);
});

test("contract fails closed when secret is missing or too short", async () => {
  let requests = 0;
  await assert.rejects(sendBdsObservation(base({
    getSecret: async () => undefined,
    request: async () => { requests += 1; return { status: 202 }; }
  })), /secret is missing or invalid/);
  assert.equal(requests, 0);
});

test("contract does not retry authentication or schema failures", async () => {
  for (const status of [400, 401, 403, 413, 415]) {
    let requests = 0;
    const result = await sendBdsObservation(base({
      request: async () => { requests += 1; return { status }; }
    }));
    assert.equal(result.accepted, false);
    assert.equal(result.status, status);
    assert.equal(result.attempts, 1);
    assert.equal(requests, 1);
  }
});

test("contract retries bounded transient server and rate-limit responses", async () => {
  let requests = 0;
  const result = await sendBdsObservation(base({
    maxRetries: 2,
    request: async () => {
      requests += 1;
      return { status: requests < 3 ? 503 : 202 };
    }
  }));
  assert.deepEqual(result, { accepted: true, status: 202, attempts: 3 });
  assert.equal(requests, 3);
});

test("contract stops after the configured retry budget", async () => {
  let requests = 0;
  const result = await sendBdsObservation(base({
    maxRetries: 1,
    request: async () => { requests += 1; return { status: 503 }; }
  }));
  assert.equal(result.accepted, false);
  assert.equal(result.status, 503);
  assert.equal(result.attempts, 2);
  assert.equal(requests, 2);
});

test("contract converts exhausted network errors into a safe failure result", async () => {
  let requests = 0;
  const result = await sendBdsObservation(base({
    maxRetries: 1,
    request: async () => { requests += 1; throw new Error("simulated network failure"); }
  }));
  assert.deepEqual(result, {
    accepted: false,
    status: null,
    attempts: 2,
    reason: "transport_error"
  });
  assert.equal(requests, 2);
});

test("contract rejects oversized observations before making a request", async () => {
  let requests = 0;
  const result = base({
    observation: { payload: "x".repeat(70 * 1024) },
    request: async () => { requests += 1; return { status: 202 }; }
  });
  await assert.rejects(sendBdsObservation(result), /64 KiB/);
  assert.equal(requests, 0);
});
