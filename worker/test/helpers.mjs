// In-memory stand-ins for Durable Objects and the model provider. No network.
import worker, { Room } from "../src/index.js";
import "../../site/js/shared.js";
import "../../site/js/scenarios.js";

export const { topics } = globalThis.MPScenarios;

export class MemoryStorage {
  constructor() { this.map = new Map(); this.alarmAt = null; }
  async get(k) { return structuredClone(this.map.get(k)); }
  async put(k, v) {
    for (const [key, value] of typeof k === "string" ? [[k, v]] : Object.entries(k)) this.map.set(key, structuredClone(value));
  }
  async delete(k) { return this.map.delete(k); }
  async list({ prefix = "" } = {}) {
    return new Map([...this.map.entries()].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, structuredClone(v)]));
  }
  async setAlarm(t) { this.alarmAt = t; }
  async deleteAlarm() { this.alarmAt = null; }
  async deleteAll() { this.map.clear(); }
  dump() { return JSON.stringify([...this.map.entries()]); }
}

// Turns a scripted demo turn into the JSON a model would return.
export function modelJson(turn, overrides = {}) {
  return {
    status: "ready",
    hold_message: "",
    ledger: turn.ledger.map(([kind, , original], i) => ({ id: `c${i}`, original, kind, plain_meaning: original, strength: "certain" })),
    civil_version: turn.civil,
    trace: turn.ledger.map(([, action, , civil_words, reason], i) => ({ ledger_id: `c${i}`, action, civil_words, reason: reason || "" })),
    rests_on: turn.rests,
    private_notes: {
      about_your_side: { strongest_value: turn.you.value, look_closer: turn.you.look },
      about_their_side: { real_concern: turn.them.concern, strongest_point: turn.them.strongest },
      underneath: { text: turn.underneath, stated_by_author: false },
      evidence_checks: [],
    },
    ...overrides,
  };
}

// The simplest valid answer: pass a message through untouched.
export function passThrough(text, overrides = {}) {
  return {
    status: "ready", hold_message: "",
    ledger: [{ id: "c1", original: text, kind: "claim", plain_meaning: text, strength: "certain" }],
    civil_version: text,
    trace: [{ ledger_id: "c1", action: "kept", civil_words: text, reason: "" }],
    rests_on: { values: ["Fairness"], evidence: ["Lived experience"] },
    private_notes: {
      about_your_side: { strongest_value: "v", look_closer: "l" },
      about_their_side: { real_concern: "r", strongest_point: "s" },
      underneath: { text: "u?", stated_by_author: false }, evidence_checks: [],
    },
    ...overrides,
  };
}

export const block = (message, name) => {
  const m = message.match(new RegExp(`<${name}-(\\w+)>\\n([\\s\\S]*?)\\n</${name}-\\1>`));
  return m ? m[2] : null;
};

// answer(userMessage, callNumber) → object to return as the model's JSON, or a Response.
export function setup({ answer, env: extra = {} } = {}) {
  const rooms = new Map();
  const calls = [];
  const clock = { now: Date.UTC(2027, 2, 8) };
  const env = {
    ENVIRONMENT: "production",
    ALLOWED_ORIGINS: "https://site.test",
    SITE_URL: "https://site.test/app",
    PILOT_CODE: "pilot",
    LLM_PROVIDER: "anthropic",
    LLM_MODEL: "test-model",
    LLM_API_KEY: "test-key-not-real",
    TEST_NOW: () => clock.now,
    TEST_FETCH: async (url, init) => {
      const body = JSON.parse(init.body);
      const user = body.messages.at(-1).content;
      calls.push({ url, headers: init.headers, body, user });
      const out = await answer(user, calls.length);
      if (out instanceof Response) return out;
      return Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(out) }] });
    },
    ...extra,
  };
  env.ROOMS = {
    idFromName: (name) => name,
    get: (id) => {
      if (!rooms.has(id)) {
        const storage = new MemoryStorage();
        rooms.set(id, { storage, room: new Room({ storage }, env) });
      }
      return rooms.get(id).room;
    },
  };
  const api = async (method, path, { token, body, headers = {} } = {}) => {
    const res = await worker.fetch(new Request(`https://api.test${path}`, {
      method,
      headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    }), env);
    const text = await res.text();
    return { status: res.status, headers: res.headers, data: text ? JSON.parse(text) : null };
  };
  const openRoom = async () => {
    const a = (await api("POST", "/api/rooms", { body: { pilotCode: "pilot", topic: "Test topic", agreed: true } })).data;
    const b = (await api("POST", `/api/rooms/${a.room}/join`, { body: { invite: a.invite, agreed: true } })).data;
    const base = `/api/rooms/${a.room}`;
    return {
      base, a, b, tokens: { A: a.token, B: b.token }, storage: rooms.get(a.room).storage, object: rooms.get(a.room).room,
      send: (seat, text, more = {}) => api("POST", `${base}/drafts`, { token: seat === "A" ? a.token : b.token, body: { text, ...more } }),
      reply: (seat, draftId, body) => api("POST", `${base}/drafts/${draftId}/answer`, { token: seat === "A" ? a.token : b.token, body }),
      view: (seat) => api("GET", base, { token: seat === "A" ? a.token : b.token }),
    };
  };
  return { env, api, calls, rooms, clock, openRoom };
}
