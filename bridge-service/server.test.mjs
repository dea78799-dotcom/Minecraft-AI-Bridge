import test from "node:test";
import assert from "node:assert/strict";
import { createBridgeServer } from "./server.mjs";

const TOKEN = "test-token-that-is-long-enough-for-the-bridge";
const validObservation = () => ({
  protocol_version: "0.1",
  message_id: "message-001",
  session_id: "session-001",
  sent_at: "2026-12-18T00:00:00.000Z",
  type: "observation",
  payload: {
    dimension: "minecraft:overworld",
    player_position: { x: 1, y: 64, z: -2 },
    nearby_entities: [{ type_id: "minecraft:cow", distance: 4.5 }]
  }
});

async function withServer(run) {
  const server = createBridgeServer({ token: TOKEN });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

async function post(baseUrl, body, options = {}) {
  return fetch(`${baseUrl}/v1/observations`, {
    method: "POST",
    headers: {
      authorization: options.authorization ?? `Bearer ${TOKEN}`,
      "content-type": options.contentType ?? "application/json"
    },
    body: typeof body === "string" ? body : JSON.stringify(body)
  });
}

test("requires a sufficiently long server token", () => {
  assert.throws(() => createBridgeServer({ token: "short" }), /at least 32 characters/);
});

test("health endpoint reports service status", async () => {
  await withServer(async (url) => {
    const response = await fetch(`${url}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok", service: "observation-bridge" });
  });
});

test("accepts a valid authenticated observation", async () => {
  await withServer(async (url) => {
    const response = await post(url, validObservation());
    assert.equal(response.status, 202);
    assert.equal((await response.json()).accepted, true);
  });
});

test("rejects missing or incorrect authentication", async () => {
  await withServer(async (url) => {
    assert.equal((await post(url, validObservation(), { authorization: "" })).status, 401);
    assert.equal((await post(url, validObservation(), { authorization: "Bearer wrong-token" })).status, 401);
  });
});

test("rejects unsupported routes and content types", async () => {
  await withServer(async (url) => {
    assert.equal((await fetch(`${url}/unknown`)).status, 404);
    assert.equal((await post(url, validObservation(), { contentType: "text/plain" })).status, 415);
  });
});

test("rejects malformed JSON and oversized request bodies", async () => {
  await withServer(async (url) => {
    assert.equal((await post(url, "{")).status, 400);
    assert.equal((await post(url, "x".repeat(65 * 1024))).status, 413);
  });
});

test("rejects invalid fields, non-finite values, and excessive entity lists", async () => {
  await withServer(async (url) => {
    const extraField = validObservation();
    extraField.untrusted = true;
    assert.equal((await post(url, extraField)).status, 400);

    const invalidCoordinate = validObservation();
    invalidCoordinate.payload.player_position.x = null;
    assert.equal((await post(url, invalidCoordinate)).status, 400);

    const tooManyEntities = validObservation();
    tooManyEntities.payload.nearby_entities = Array.from({ length: 65 }, () => ({
      type_id: "minecraft:cow",
      distance: 1
    }));
    assert.equal((await post(url, tooManyEntities)).status, 400);
  });
});

test("rejects duplicate message IDs within a session", async () => {
  await withServer(async (url) => {
    assert.equal((await post(url, validObservation())).status, 202);
    assert.equal((await post(url, validObservation())).status, 409);
  });
});

test("applies a per-session request rate limit", async () => {
  await withServer(async (url) => {
    let finalResponse;
    for (let index = 0; index < 61; index += 1) {
      const observation = validObservation();
      observation.message_id = `message-${index}`;
      finalResponse = await post(url, observation);
    }
    assert.equal(finalResponse.status, 429);
  });
});
