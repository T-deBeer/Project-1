// Shared helpers for Netlify Functions (no dependencies).

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

export const methodNotAllowed = (allowed) =>
  json({ error: `Method not allowed. Use ${allowed}.` }, 405);

export async function readJson(req, maxBytes = 64 * 1024) {
  const text = await req.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    throw new HttpError(413, "Request body too large.");
  }
  try {
    return JSON.parse(text || "{}");
  } catch {
    throw new HttpError(400, "Request body must be valid JSON.");
  }
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wrap a handler so HttpError becomes a clean JSON response and anything
// unexpected becomes a generic 500 (no stack traces leak to clients).
export function handle(fn) {
  return async (req) => {
    try {
      return await fn(req);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: "Internal server error." }, 500);
    }
  };
}

// Validate that `value` is a finite number, optionally non-negative.
export function num(value, name, { min = -Infinity, max = Infinity } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new HttpError(400, `"${name}" must be a number.`);
  }
  if (value < min || value > max) {
    throw new HttpError(400, `"${name}" must be between ${min} and ${max}.`);
  }
  return value;
}

export function list(value, name, maxItems = 200) {
  if (!Array.isArray(value)) throw new HttpError(400, `"${name}" must be an array.`);
  if (value.length > maxItems) throw new HttpError(400, `"${name}" can have at most ${maxItems} items.`);
  return value;
}

export const round2 = (n) => Math.round(n * 100) / 100;
