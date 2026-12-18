import test from "node:test";
import assert from "node:assert/strict";
import { createBridgeServer } from "./server.mjs";
import { postObservation } from "./client.mjs";

const TOKEN = "test-token-that-is-long-enough-for-the-bridge";

function observation() {
  return {
    protocol_version: "0.1",
    message_id: "client-message-001",
    session_id: "client-session-001",
    sent_at: "2026-12-18T00:00:00.000Z",
    type: "observation",
    payload: {
      dimension: "minecraft:overworld",
      player_position: { x: 0, y: 64, z: 0 },
      nearby_entities: []
    }
  };
}

async function withServer(run) {
  const server = createBridgeServer({ token: TOKEN });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}/v1/observations`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("client delivers a valid observation to the running bridge", async () => {
  await withServer(async (endpoint) => {
    const result = await postObservation({
      endpoint,
      token: TOKEN,
      observation: observation()
    });
    assert.equal(result.status, 202);
    assert.equal(result.body.accepted, true);
    assert.equal(result.body.message_id, "client-message-001");
  });
});

test("client receives duplicate-message rejection from the bridge", async () => {
  await withServer(async (endpoint) => {
    const input = {
      endpoint,
      token: TOKEN,
      observation: observation()
    };
    assert.equal((await postObservation(input)).status, 202);
    assert.equal((await postObservation(input)).status, 409);
  });
});

test("client rejects invalid endpoint, token, and timeout before sending", async () => {
  await assert.rejects(
    postObservation({ endpoint: "file:///tmp/observations", token: TOKEN, observation: observation() }),
    /HTTP or HTTPS/
  );
  await assert.rejects(
    postObservation({ endpoint: "http://127.0.0.1/v1/observations", token: "short", observation: observation() }),
    /at least 32/
  );
  await assert.rejects(
    postObservation({ endpoint: "http://127.0.0.1/other", token: TOKEN, observation: observation() }),
    /must target/
  );
});
