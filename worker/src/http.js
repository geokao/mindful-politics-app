// Small response helpers. Error text is written for the person reading it.

export class ApiError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}

export function errorResponse(err) {
  if (err instanceof ApiError) return json({ error: err.code, message: err.message, ...err.extra }, err.status);
  // Never echo unexpected errors: they could contain message text.
  console.error("unexpected_error", err && err.name);
  return json({ error: "unexpected", message: "Something went wrong on our side. Nothing was sent. Please try again." }, 500);
}

const MAX_BODY_BYTES = 16 * 1024;

export async function readJson(request) {
  if (!/^application\/json\b/i.test(request.headers.get("content-type") || "")) {
    throw new ApiError(415, "json_required", "Send the request as application/json.");
  }
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES) {
    throw new ApiError(413, "too_large", "That request is too large.");
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new ApiError(413, "too_large", "That request is too large.");
  try {
    const body = JSON.parse(text || "{}");
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch { /* fall through */ }
  throw new ApiError(400, "bad_json", "The request body is not valid JSON.");
}
