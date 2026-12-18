const MAX_BODY_BYTES = 64 * 1024;
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

function validateEndpoint(endpoint, allowedHosts) {
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    throw new TypeError("endpoint must be a valid URL.");
  }
  if (url.protocol !== "https:") {
    throw new TypeError("BDS transport requires HTTPS.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new TypeError("endpoint must not contain credentials, query, or fragment.");
  }
  if (url.pathname !== "/v1/observations") {
    throw new TypeError("endpoint must target /v1/observations exactly.");
  }
  if (!allowedHosts.includes(url.hostname)) {
    throw new TypeError("endpoint host is not allowlisted.");
  }
  return url;
}

export async function sendBdsObservation({
  endpoint,
  observation,
  getSecret,
  allowedHosts,
  request = fetch,
  timeoutMs = 5000,
  maxRetries = 2,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
}) {
  if (typeof getSecret !== "function") {
    throw new TypeError("getSecret must be a secret-provider function.");
  }
  if (!Array.isArray(allowedHosts) || allowedHosts.length === 0 ||
      allowedHosts.some((host) => typeof host !== "string" || !host.trim())) {
    throw new TypeError("allowedHosts must be a non-empty list of hostnames.");
  }
  if (typeof request !== "function") {
    throw new TypeError("request must be a function.");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30_000) {
    throw new RangeError("timeoutMs must be an integer from 1 to 30000.");
  }
  if (!Number.isInteger(maxRetries) || maxRetries < 0 || maxRetries > 3) {
    throw new RangeError("maxRetries must be an integer from 0 to 3.");
  }

  const url = validateEndpoint(endpoint, allowedHosts);
  const token = await getSecret("bridge-token");
  if (typeof token !== "string" || token.length < 32) {
    throw new Error("BDS bridge secret is missing or invalid.");
  }

  const body = JSON.stringify(observation);
  if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) {
    throw new RangeError("Observation exceeds the 64 KiB request limit.");
  }

  for (let attempt = 0; ; attempt += 1) {
    let response;
    try {
      response = await request(url, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json"
        },
        body,
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (attempt >= maxRetries) {
        return { accepted: false, status: null, attempts: attempt + 1, reason: "transport_error" };
      }
      await sleep(100 * (2 ** attempt));
      continue;
    }

    if (response.status >= 200 && response.status < 300) {
      return { accepted: true, status: response.status, attempts: attempt + 1 };
    }

    if (!RETRYABLE_STATUSES.has(response.status) || attempt >= maxRetries) {
      return {
        accepted: false,
        status: response.status,
        attempts: attempt + 1,
        reason: response.status === 401 || response.status === 403
          ? "authentication_rejected"
          : response.status === 400 || response.status === 413 || response.status === 415
            ? "request_rejected"
            : "remote_rejected"
      };
    }

    await sleep(100 * (2 ** attempt));
  }
}
