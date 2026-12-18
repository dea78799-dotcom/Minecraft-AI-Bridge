const MAX_BODY_BYTES = 64 * 1024;

export async function postObservation({
  endpoint,
  token,
  observation,
  timeoutMs = 5000
}) {
  if (typeof endpoint !== "string") {
    throw new TypeError("endpoint must be a URL string.");
  }
  const url = new URL(endpoint);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new TypeError("endpoint must use HTTP or HTTPS.");
  }
  if (!url.pathname.endsWith("/v1/observations")) {
    throw new TypeError("endpoint must target /v1/observations.");
  }
  if (typeof token !== "string" || token.length < 32) {
    throw new TypeError("token must contain at least 32 characters.");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000) {
    throw new RangeError("timeoutMs must be an integer from 1 to 30000.");
  }

  const body = JSON.stringify(observation);
  if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) {
    throw new RangeError("Observation exceeds the 64 KiB request limit.");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json"
    },
    body,
    signal: AbortSignal.timeout(timeoutMs)
  });

  let responseBody = null;
  try {
    responseBody = await response.json();
  } catch {
    // Preserve the HTTP status even if a proxy returns a non-JSON response.
  }

  return {
    status: response.status,
    body: responseBody
  };
}
