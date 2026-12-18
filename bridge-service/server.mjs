import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_SESSIONS = 1000;
const SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_MESSAGES_PER_MINUTE = 60;
const MAX_RECENT_MESSAGE_IDS = 256;

function jsonResponse(response, status, body) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  response.end(JSON.stringify(body));
}

function hasExactKeys(value, keys) {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key));
}

function isBoundedString(value, maxLength) {
  return typeof value === "string" &&
    value.length > 0 &&
    value.length <= maxLength;
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validateObservation(value) {
  if (!hasExactKeys(value, [
    "protocol_version", "message_id", "session_id", "sent_at", "type", "payload"
  ])) return "Envelope fields are invalid.";

  if (value.protocol_version !== "0.1" || value.type !== "observation") {
    return "Unsupported protocol version or message type.";
  }
  if (!isBoundedString(value.message_id, 128) ||
      !/^[A-Za-z0-9._:-]+$/.test(value.message_id)) {
    return "message_id is invalid.";
  }
  if (!isBoundedString(value.session_id, 128) ||
      !/^[A-Za-z0-9._:-]+$/.test(value.session_id)) {
    return "session_id is invalid.";
  }
  if (typeof value.sent_at !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value.sent_at) ||
      !Number.isFinite(Date.parse(value.sent_at))) {
    return "sent_at must be a valid UTC ISO-8601 timestamp.";
  }

  const payload = value.payload;
  if (!hasExactKeys(payload, ["dimension", "player_position", "nearby_entities"])) {
    return "Observation payload fields are invalid.";
  }
  if (!isBoundedString(payload.dimension, 64)) return "dimension is invalid.";

  const position = payload.player_position;
  if (!hasExactKeys(position, ["x", "y", "z"]) ||
      !["x", "y", "z"].every((key) => isFiniteNumber(position[key]))) {
    return "player_position must contain finite x, y, and z coordinates.";
  }

  if (!Array.isArray(payload.nearby_entities) || payload.nearby_entities.length > 64) {
    return "nearby_entities must be an array containing at most 64 entries.";
  }
  for (const entity of payload.nearby_entities) {
    if (!hasExactKeys(entity, ["type_id", "distance"]) ||
        !isBoundedString(entity.type_id, 128) ||
        !isFiniteNumber(entity.distance) ||
        entity.distance < 0) {
      return "A nearby entity entry is invalid.";
    }
  }
  return null;
}

async function readJsonBody(request) {
  const chunks = [];
  let totalBytes = 0;
  let tooLarge = false;

  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      tooLarge = true;
    } else if (!tooLarge) {
      chunks.push(chunk);
    }
  }

  if (tooLarge) {
    const error = new Error("Request body exceeds the 64 KiB limit.");
    error.statusCode = 413;
    throw error;
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Request body must contain valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

function isAuthorized(request, token) {
  const header = request.headers.authorization;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return false;

  const supplied = Buffer.from(header.slice(7));
  const expected = Buffer.from(token);
  return supplied.length === expected.length &&
    supplied.length > 0 &&
    timingSafeEqual(supplied, expected);
}

import { timingSafeEqual } from "node:crypto";

export function createBridgeServer({ token, now = Date.now } = {}) {
  if (typeof token !== "string" || token.length < 32) {
    throw new Error("A BRIDGE_TOKEN of at least 32 characters is required.");
  }

  const sessions = new Map();

  function pruneSessions(currentTime) {
    for (const [id, session] of sessions) {
      if (currentTime - session.lastSeenAt > SESSION_TTL_MS) sessions.delete(id);
    }
  }

  const server = createServer(async (request, response) => {
    if (request.method === "GET" && request.url === "/health") {
      return jsonResponse(response, 200, { status: "ok", service: "observation-bridge" });
    }

    if (request.method !== "POST" || request.url !== "/v1/observations") {
      return jsonResponse(response, 404, { error: "Not found." });
    }
    if (!isAuthorized(request, token)) {
      return jsonResponse(response, 401, { error: "Unauthorized." });
    }
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers["content-type"] ?? "")) {
      return jsonResponse(response, 415, { error: "Content-Type must be application/json." });
    }

    let observation;
    try {
      observation = await readJsonBody(request);
    } catch (error) {
      return jsonResponse(response, error.statusCode ?? 400, { error: error.message });
    }

    const validationError = validateObservation(observation);
    if (validationError) {
      return jsonResponse(response, 400, { error: validationError });
    }

    const currentTime = now();
    pruneSessions(currentTime);

    let session = sessions.get(observation.session_id);
    if (!session) {
      if (sessions.size >= MAX_SESSIONS) {
        return jsonResponse(response, 503, { error: "Session capacity reached; retry later." });
      }
      session = {
        lastSeenAt: currentTime,
        windowStartedAt: currentTime,
        messageCount: 0,
        recentMessageIds: new Set()
      };
      sessions.set(observation.session_id, session);
    }

    if (session.recentMessageIds.has(observation.message_id)) {
      return jsonResponse(response, 409, { error: "Duplicate message_id." });
    }
    if (currentTime - session.windowStartedAt >= 60_000) {
      session.windowStartedAt = currentTime;
      session.messageCount = 0;
    }
    if (session.messageCount >= MAX_MESSAGES_PER_MINUTE) {
      return jsonResponse(response, 429, { error: "Session rate limit exceeded." });
    }

    session.lastSeenAt = currentTime;
    session.messageCount += 1;
    session.recentMessageIds.add(observation.message_id);
    if (session.recentMessageIds.size > MAX_RECENT_MESSAGE_IDS) {
      const oldest = session.recentMessageIds.values().next().value;
      session.recentMessageIds.delete(oldest);
    }

    return jsonResponse(response, 202, {
      accepted: true,
      protocol_version: "0.1",
      session_id: observation.session_id,
      message_id: observation.message_id
    });
  });

  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = process.env.BRIDGE_TOKEN;
  if (!token || token.length < 32) {
    console.error("Set BRIDGE_TOKEN to a random secret of at least 32 characters.");
    process.exitCode = 1;
  } else {
    const host = process.env.BRIDGE_HOST ?? "127.0.0.1";
    const port = Number(process.env.BRIDGE_PORT ?? "8787");
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      console.error("BRIDGE_PORT must be an integer between 1 and 65535.");
      process.exitCode = 1;
    } else {
      const server = createBridgeServer({ token });
      server.listen(port, host, () => {
        console.log(`Observation Bridge listening on http://${host}:${port}`);
      });
    }
  }
}
