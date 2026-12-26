// One Durable Object per room. It holds exactly two seats, A and B, and everything they share.
//
// Storage keys
//   meta            { topic, createdAt, lastActiveAt, translations }
//   seat:A, seat:B  { tokenHash, joinedAt, holds, paused, recent: [timestamps] }
//   invite          { hash, expiresAt }            deleted when used, so it works once
//   msg:00001       { seq, from, text, restsOn, deliveredAt }
//   draft:A         { id, raw, version, createdAt }  the raw text is deleted on delivery
//   note:A:00001    { forMessage, whatChanged, privateNotes }  the author's private notebook
//
// Rules this file keeps, each with a test in worker/test/room.test.mjs
//   1. Nothing is delivered that its author did not confirm, in exactly those words.
//   2. Nothing private to one seat is ever in a response to the other seat.
//   3. The model sees delivered messages only, never the other person's raw text or notes.
import { ApiError, errorResponse, json, readJson } from "./http.js";
import { randomToken, sameHash, sha256 } from "./tokens.js";
import { requireModel } from "./llm.js";
import { translate } from "./translate.js";
import { normalize } from "./integrity.js";

const DAY = 86_400_000;
const pad = (n) => String(n).padStart(5, "0");
const num = (v, fallback) => (Number(v) > 0 ? Number(v) : fallback);

export class Room {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.env = env;
    this.busy = new Set(); // seats with a model call in flight
    this.fetcher = env.TEST_FETCH; // undefined outside the tests
    this.now = env.TEST_NOW || (() => Date.now());
    this.limits = {
      maxChars: num(env.MAX_MESSAGE_CHARS, 2000),
      perTenMinutes: num(env.MAX_TRANSLATIONS_PER_10_MIN, 10),
      perRoom: num(env.MAX_TRANSLATIONS_PER_ROOM, 80),
      inviteDays: num(env.INVITE_DAYS, 7),
      roomDays: num(env.ROOM_DAYS, 30),
      holdsBeforePause: num(env.HOLDS_BEFORE_PAUSE, 3),
    };
  }

  // Called only by the Worker in index.js. Paths here are internal.
  async fetch(request) {
    try {
      const url = new URL(request.url);
      const parts = url.pathname.split("/").filter(Boolean);
      const route = `${request.method} /${parts[0] || ""}${parts.length > 1 ? "/:id" : ""}${parts[2] ? `/${parts[2]}` : ""}`;

      if (route === "POST /create") return json(await this.create(await readJson(request)), 201);

      const meta = await this.storage.get("meta");
      if (!meta) throw new ApiError(404, "room_not_found", "This room doesn't exist, or it has been deleted.");
      if (route === "POST /join") return json(await this.join(await readJson(request)), 201);

      const seat = await this.authenticate(request);
      if (route === "GET /state") return json(await this.state(seat, meta));
      if (route === "DELETE /room") return json(await this.destroy());
      if (route === "POST /drafts") return json(await this.newDraft(seat, await readJson(request)));
      if (route === "POST /drafts/:id/answer") return json(await this.answer(seat, parts[1], await readJson(request)));
      throw new ApiError(404, "not_found", "There is nothing at this address.");
    } catch (err) {
      return errorResponse(err);
    }
  }

  /* ---------------------------- Seats ---------------------------- */

  async create({ topic }) {
    if (await this.storage.get("meta")) throw new ApiError(409, "room_exists", "This room already exists.");
    const token = randomToken();
    const invite = randomToken();
    const now = this.now();
    await this.storage.put({
      meta: { topic: String(topic || "").trim().slice(0, 120), createdAt: now, lastActiveAt: now, translations: 0 },
      "seat:A": { tokenHash: await sha256(token), joinedAt: now, holds: 0, paused: false, recent: [] },
      invite: { hash: await sha256(invite), expiresAt: now + this.limits.inviteDays * DAY },
    });
    await this.touch();
    return { seat: "A", token, invite, inviteExpiresAt: now + this.limits.inviteDays * DAY };
  }

  async join({ invite }) {
    const stored = await this.storage.get("invite");
    const hash = await sha256(invite || "");
    // Same answer for used, wrong, and never existed, so a guess learns nothing.
    if (!stored || !sameHash(stored.hash, hash)) {
      throw new ApiError(403, "invite_not_valid", "This invite link isn't valid. It may have been used already. Ask for a new one.");
    }
    if (this.now() > stored.expiresAt) throw new ApiError(410, "invite_expired", "This invite link has expired. Ask for a new one.");
    if (await this.storage.get("seat:B")) throw new ApiError(409, "room_full", "Two people are already in this room.");
    const token = randomToken();
    await this.storage.put("seat:B", { tokenHash: await sha256(token), joinedAt: this.now(), holds: 0, paused: false, recent: [] });
    await this.storage.delete("invite");
    await this.touch();
    return { seat: "B", token };
  }

  async authenticate(request) {
    const given = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const hash = await sha256(given);
    for (const seat of ["A", "B"]) {
      const s = await this.storage.get(`seat:${seat}`);
      if (given && s && sameHash(s.tokenHash, hash)) return seat;
    }
    throw new ApiError(401, "not_in_room", "This link doesn't open this room.");
  }

  /* ---------------------------- Reading ---------------------------- */

  async messages() {
    return [...(await this.storage.list({ prefix: "msg:" })).values()];
  }
  // Person A opens. After that, turns alternate.
  static turnOf(messages) {
    return messages.length && messages[messages.length - 1].from === "A" ? "B" : "A";
  }

  // Everything this seat may see. Built up from allowed fields, never by trimming a bigger object.
  async state(seat, meta) {
    const messages = await this.messages();
    const draft = await this.storage.get(`draft:${seat}`);
    const notes = [...(await this.storage.list({ prefix: `note:${seat}:` })).values()];
    return {
      seat,
      topic: meta.topic,
      bothJoined: Boolean(await this.storage.get("seat:B")),
      yourTurn: Room.turnOf(messages) === seat,
      messages: messages.map((m) => ({ seq: m.seq, from: m.from, text: m.text, restsOn: m.restsOn, deliveredAt: m.deliveredAt })),
      yourDraft: draft ? { draftId: draft.id, raw: draft.raw, ...draft.version } : null,
      yourNotebook: notes,
      expiresAt: meta.lastActiveAt + this.limits.roomDays * DAY,
    };
  }

  /* ---------------------------- Writing ---------------------------- */

  async newDraft(seat, body) {
    const raw = this.readText(body.text, "text");
    return this.runTranslation(seat, { mode: "translate", rawMessage: raw, crisisAcknowledged: body.crisisAcknowledged === true }, raw);
  }

  async answer(seat, draftId, body) {
    const draft = await this.storage.get(`draft:${seat}`);
    // Each version has its own id, so "yes" can only ever mean the version on the author's screen.
    if (!draft || draft.id !== draftId) {
      throw new ApiError(409, "draft_replaced", "This version has been replaced. Please read the latest one before you answer.");
    }
    if (this.busy.has(seat)) throw new ApiError(409, "still_translating", "Your last message is still being translated.");
    if (body.answer === "yes_exactly") {
      return this.deliver(seat, draft, body.shareRestsOn !== false);
    }
    if (body.answer === "not_quite") {
      return this.runTranslation(seat, {
        mode: "correction",
        rawMessage: draft.raw,
        previousVersion: draft.version.civilVersion,
        correction: this.readText(body.correction, "correction"),
        crisisAcknowledged: body.crisisAcknowledged === true,
      }, draft.raw);
    }
    if (body.answer === "edited") {
      const text = this.readText(body.text, "text");
      // Typing the words is confirming them, but only if they pass the check untouched.
      const result = await this.runTranslation(seat, { mode: "edit", rawMessage: text, crisisAcknowledged: body.crisisAcknowledged === true }, draft.raw);
      if (result.status !== "ready" || !result.unchanged) return result;
      const latest = await this.storage.get(`draft:${seat}`);
      if (!latest || latest.id !== result.draftId || normalize(latest.version.civilVersion) !== normalize(text)) return result;
      // Share the values and evidence line they already saw, never a new one they haven't.
      latest.version.restsOn = draft.version.restsOn;
      return this.deliver(seat, latest, body.shareRestsOn !== false);
    }
    throw new ApiError(400, "bad_answer", "The answer must be yes_exactly, not_quite, or edited.");
  }

  async runTranslation(seat, input, rawToKeep) {
    requireModel(this.env); // Before anything is counted or stored
    const seatInfo = await this.storage.get(`seat:${seat}`);
    if (seatInfo.paused) {
      throw new ApiError(403, "seat_paused", "This conversation is paused for you because several messages read as threats.");
    }
    const messages = await this.messages();
    if (Room.turnOf(messages) !== seat) {
      throw new ApiError(409, "not_your_turn", "It's the other person's turn. You can write once their reply arrives.");
    }
    if (this.busy.has(seat)) throw new ApiError(409, "still_translating", "Your last message is still being translated.");
    this.busy.add(seat);
    try {
      await this.countTranslation(seat);
      const meta = await this.storage.get("meta");
      const result = await translate(this.env, {
        ...input,
        author: seat,
        topic: meta.topic,
        conversation: messages.map((m) => ({ from: m.from, text: m.text })),
      }, this.fetcher);

      // The room can be deleted while the model is thinking. Don't write into an empty room.
      if (!(await this.storage.get("meta"))) throw new ApiError(404, "room_not_found", "This room has been deleted.");
      if (Room.turnOf(await this.messages()) !== seat) throw new ApiError(409, "not_your_turn", "It's the other person's turn.");

      if (result.status !== "ready") {
        await this.countHold(seat, result.status);
        return result; // Held messages are not stored
      }
      const { status, ...version } = result;
      const draft = { id: randomToken(12), raw: rawToKeep, version, createdAt: this.now() };
      await this.storage.put(`draft:${seat}`, draft);
      await this.touch();
      return { status, draftId: draft.id, ...version };
    } finally {
      this.busy.delete(seat);
    }
  }

  async deliver(seat, draft, shareRestsOn) {
    const messages = await this.messages();
    if (Room.turnOf(messages) !== seat) throw new ApiError(409, "not_your_turn", "It's the other person's turn.");
    const seq = messages.length + 1;
    const message = {
      seq,
      from: seat,
      text: draft.version.civilVersion,
      restsOn: shareRestsOn ? draft.version.restsOn : null,
      deliveredAt: this.now(),
    };
    await this.storage.put({
      [`msg:${pad(seq)}`]: message,
      [`note:${seat}:${pad(seq)}`]: {
        forMessage: seq,
        whatChanged: draft.version.whatChanged,
        privateNotes: draft.version.privateNotes,
      },
    });
    await this.storage.delete(`draft:${seat}`); // The raw message goes with it
    await this.touch();
    return { status: "delivered", message };
  }

  /* ---------------------------- Limits ---------------------------- */

  readText(value, field) {
    const text = typeof value === "string" ? value.trim() : "";
    if (!text) throw new ApiError(400, "empty", `Please write something first (${field}).`);
    if ([...text].length > this.limits.maxChars) {
      throw new ApiError(413, "too_long", `Please keep it under ${this.limits.maxChars} characters.`);
    }
    return text;
  }

  async countTranslation(seat) {
    const now = this.now();
    const meta = await this.storage.get("meta");
    const info = await this.storage.get(`seat:${seat}`);
    const recent = info.recent.filter((t) => now - t < 600_000);
    if (recent.length >= this.limits.perTenMinutes) {
      throw new ApiError(429, "slow_down", "Let's take a short break. You can send another message in a few minutes.");
    }
    if (meta.translations >= this.limits.perRoom) {
      throw new ApiError(429, "room_limit", "This room has reached its limit for the pilot.");
    }
    await this.storage.put({
      meta: { ...meta, translations: meta.translations + 1 },
      [`seat:${seat}`]: { ...info, recent: [...recent, now] },
    });
  }

  async countHold(seat, status) {
    if (status !== "hold_threat") return;
    const info = await this.storage.get(`seat:${seat}`);
    const holds = info.holds + 1;
    await this.storage.put(`seat:${seat}`, { ...info, holds, paused: holds >= this.limits.holdsBeforePause });
  }

  /* ---------------------------- Lifetime ---------------------------- */

  async touch() {
    const meta = await this.storage.get("meta");
    const now = this.now();
    await this.storage.put("meta", { ...meta, lastActiveAt: now });
    await this.storage.setAlarm(now + this.limits.roomDays * DAY);
  }
  async alarm() {
    const meta = await this.storage.get("meta");
    if (meta && this.now() - meta.lastActiveAt < this.limits.roomDays * DAY - 60_000) {
      await this.storage.setAlarm(meta.lastActiveAt + this.limits.roomDays * DAY);
      return;
    }
    await this.destroy();
  }
  // Either person can delete the room, for both.
  async destroy() {
    await this.storage.deleteAlarm();
    await this.storage.deleteAll();
    return { status: "deleted" };
  }
}
