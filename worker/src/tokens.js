// Random tokens and safe comparison. Only hashes are ever stored.

export function randomToken(bytes = 24) {
  const buf = crypto.getRandomValues(new Uint8Array(bytes)); // 24 bytes = 192 bits
  return btoa(String.fromCharCode(...buf)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Compares two equal-length hex hashes without stopping at the first difference.
export function sameHash(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const ROOM_ID = /^[A-Za-z0-9_-]{22,64}$/;
export const DRAFT_ID = /^[A-Za-z0-9_-]{12,64}$/;
