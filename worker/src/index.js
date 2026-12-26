// Mindful Politics API. Routes:
//   GET    /api/health                                is the service up, is a model connected
//   POST   /api/rooms                                 { pilotCode, topic, agreed: true }
//   POST   /api/rooms/:room/join                      { invite, agreed: true }
//   GET    /api/rooms/:room                           Bearer token: what this person may see
//   POST   /api/rooms/:room/drafts                    Bearer: { text } → translation + private notes
//   POST   /api/rooms/:room/drafts/:draft/answer      Bearer: { answer: yes_exactly | not_quite | edited, ... }
//   DELETE /api/rooms/:room                           Bearer: deletes the room for both people
import { ApiError, errorResponse, json, readJson } from "./http.js";
import { modelStatus } from "./llm.js";
import { PROMPT_VERSION } from "./generated/shared.js";
import { DRAFT_ID, randomToken, ROOM_ID, sameHash, sha256 } from "./tokens.js";
export { Room } from "./room.js";

const DISCLOSURE =
  "Every message in this room passes through an AI translator, and its author approves the words before you read them. " +
  "Messages are sent to an AI provider to be translated. Your raw message and your private notes are never shown to the other person. " +
  "The person running this service could technically access stored messages. The room is deleted after a period of inactivity, or whenever either of you deletes it.";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin");
    const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const originOk = !origin || allowed.includes(origin);
    let response;
    try {
      if (!originOk) throw new ApiError(403, "origin_not_allowed", "This site is not allowed to use this service.");
      response = request.method === "OPTIONS" ? new Response(null, { status: 204 }) : await route(request, env);
    } catch (err) {
      response = errorResponse(err);
    }
    const headers = new Headers(response.headers);
    headers.append("vary", "Origin");
    if (origin && originOk) {
      headers.set("access-control-allow-origin", origin);
      headers.set("access-control-allow-methods", "GET, POST, DELETE");
      headers.set("access-control-allow-headers", "authorization, content-type");
      headers.set("access-control-max-age", "600");
    }
    return new Response(response.body, { status: response.status, headers });
  },
};

async function route(request, env) {
  const { pathname } = new URL(request.url);
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] !== "api") throw notFound();

  if (request.method === "GET" && parts[1] === "health" && parts.length === 2) {
    const model = modelStatus(env);
    return json({ ok: true, promptVersion: PROMPT_VERSION, model: model.ready ? "configured" : "not configured", disclosure: DISCLOSURE });
  }
  if (parts[1] !== "rooms") throw notFound();

  if (request.method === "POST" && parts.length === 2) {
    await limitByAddress(request, env);
    const body = await readJson(request);
    requireAgreement(body);
    await checkPilotCode(body.pilotCode, env);
    const room = randomToken(18);
    const created = await callRoom(env, room, "POST", "/create", { topic: body.topic });
    const data = await created.json();
    if (!created.ok) return json(data, created.status);
    // The invite goes after "#", so browsers never send it to a server or in a referrer.
    const site = String(env.SITE_URL || "").replace(/\/$/, "");
    return json({ room, ...data, inviteUrl: `${site}/#join/${room}/${data.invite}` }, 201);
  }

  const room = parts[2] || "";
  if (!ROOM_ID.test(room)) throw notFound();
  const auth = request.headers.get("authorization") || "";

  if (request.method === "POST" && parts[3] === "join" && parts.length === 4) {
    await limitByAddress(request, env);
    const body = await readJson(request);
    requireAgreement(body);
    return callRoom(env, room, "POST", "/join", { invite: String(body.invite || "") });
  }
  if (request.method === "GET" && parts.length === 3) return callRoom(env, room, "GET", "/state", null, auth);
  if (request.method === "DELETE" && parts.length === 3) return callRoom(env, room, "DELETE", "/room", null, auth);
  if (request.method === "POST" && parts[3] === "drafts" && parts.length === 4) {
    return callRoom(env, room, "POST", "/drafts", await readJson(request), auth);
  }
  if (request.method === "POST" && parts[3] === "drafts" && parts[5] === "answer" && parts.length === 6 && DRAFT_ID.test(parts[4])) {
    return callRoom(env, room, "POST", `/drafts/${parts[4]}/answer`, await readJson(request), auth);
  }
  throw notFound();
}

const notFound = () => new ApiError(404, "not_found", "There is nothing at this address.");

function requireAgreement(body) {
  if (body.agreed !== true) {
    throw new ApiError(400, "agreement_needed", "Please read and accept how this room works first.", { disclosure: DISCLOSURE });
  }
}

// Rooms cost money to run, so an unknown visitor can't open one. Closed unless configured.
async function checkPilotCode(given, env) {
  if (!env.PILOT_CODE) {
    throw new ApiError(503, "rooms_not_open", "New rooms aren't open yet. The PILOT_CODE secret is not set.");
  }
  if (!sameHash(await sha256(given || ""), await sha256(env.PILOT_CODE))) {
    throw new ApiError(403, "pilot_code_wrong", "That pilot code isn't right.");
  }
}

// Uses the Workers rate limiting binding when it is present. Room limits still apply without it.
async function limitByAddress(request, env) {
  if (!env.ADDRESS_LIMITER) return;
  const key = request.headers.get("cf-connecting-ip") || "unknown";
  const { success } = await env.ADDRESS_LIMITER.limit({ key });
  if (!success) throw new ApiError(429, "slow_down", "Too many tries. Please wait a minute.");
}

function callRoom(env, room, method, path, body, auth) {
  const stub = env.ROOMS.get(env.ROOMS.idFromName(room));
  const headers = {};
  if (body) headers["content-type"] = "application/json";
  if (auth) headers.authorization = auth;
  return stub.fetch(new Request(`https://room${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined }));
}
