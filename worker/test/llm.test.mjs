import test from "node:test";
import assert from "node:assert/strict";
import { block, passThrough, setup } from "./helpers.mjs";
import { callModel } from "../src/llm.js";
import { checkIntegrity, whatChanged } from "../src/integrity.js";
import { OUTPUT_SCHEMA, SYSTEM_PROMPT } from "../src/generated/shared.js";

const echo = (user) => passThrough(block(user, "raw_message"));

test("no key: a clear answer, nothing counted, nothing stored", async () => {
  const s = setup({ answer: echo, env: { LLM_API_KEY: undefined } });
  const room = await s.openRoom();
  const before = room.storage.dump();
  const r = await room.send("A", "Rents are too high.");
  assert.equal(r.status, 503);
  assert.equal(r.data.error, "model_not_configured");
  assert.match(r.data.message, /isn't connected to an AI model yet.*LLM_API_KEY.*not saved or sent/);
  assert.equal(room.storage.dump(), before);
  assert.equal(s.calls.length, 0);
  assert.equal((await s.api("GET", "/api/health")).data.model, "not configured");
});

test("the mock model works locally and is refused in production", async () => {
  const local = setup({ answer: echo, env: { LLM_PROVIDER: "mock", ENVIRONMENT: "local", LLM_API_KEY: undefined } });
  const room = await local.openRoom();
  const d = await room.send("A", "Rents are too high! The heat is off.");
  assert.equal(d.data.civilVersion, "Rents are too high. The heat is off.");
  assert.match(d.data.privateNotes.aboutYourSide.strongestValue, /MOCK/);
  const fixed = await room.reply("A", d.data.draftId, { answer: "not_quite", correction: "Rents are too high in my building." });
  assert.equal(fixed.data.civilVersion, "Rents are too high in my building.");
  assert.equal((await room.reply("A", fixed.data.draftId, { answer: "yes_exactly" })).data.status, "delivered");
  const prod = setup({ answer: echo, env: { LLM_PROVIDER: "mock" } });
  const r = await (await prod.openRoom()).send("A", "Rents are too high.");
  assert.equal(r.data.error, "model_not_configured");
});

test("request shape: anthropic", async () => {
  const s = setup({ answer: echo });
  await (await s.openRoom()).send("A", "Rents are too high.");
  const { url, headers, body } = s.calls[0];
  assert.equal(url, "https://api.anthropic.com/v1/messages");
  assert.equal(headers["x-api-key"], "test-key-not-real");
  assert.equal(headers["anthropic-version"], "2023-06-01");
  assert.equal(body.model, "test-model");
  assert.equal(body.system[0].text, SYSTEM_PROMPT);
  assert.deepEqual(body.output_config.format.schema, OUTPUT_SCHEMA);
});

test("request shape: openai-compatible", async () => {
  let seen;
  const env = { LLM_PROVIDER: "openai-compatible", LLM_MODEL: "m", LLM_API_KEY: "k", LLM_BASE_URL: "https://llm.test/v1/" };
  const out = await callModel(env, "hello", async (url, init) => {
    seen = { url, headers: init.headers, body: JSON.parse(init.body) };
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(passThrough("Hi there.")) } }] });
  });
  assert.equal(out.civil_version, "Hi there.");
  assert.equal(seen.url, "https://llm.test/v1/chat/completions");
  assert.equal(seen.headers.authorization, "Bearer k");
  assert.equal(seen.body.messages[0].content, SYSTEM_PROMPT);
  assert.equal(seen.body.response_format.json_schema.strict, true);
});

test("provider trouble gives a plain answer and never repeats the message or the key", async () => {
  const secret = "My private raw words.";
  const cases = [
    [() => new Response(`bad ${secret} test-key-not-real`, { status: 500 }), 502, "model_error"],
    [() => new Response("", { status: 429 }), 503, "model_busy"],
    [() => new Response("", { status: 401 }), 502, "model_error"],
    [() => Response.json({ stop_reason: "refusal", content: [] }), 422, "model_declined"],
    [() => Response.json({ stop_reason: "max_tokens", content: [{ type: "text", text: "{" }] }), 502, "model_unreadable"],
    [() => Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: "Sure! Here you go." }] }), 502, "model_unreadable"],
    [() => Response.json({ stop_reason: "end_turn", content: [{ type: "text", text: "{\"status\":\"ready\"}" }] }), 502, "model_unreadable"],
    [() => { throw new Error(`network ${secret}`); }, 504, "model_unreachable"],
  ];
  const log = console.error;
  const lines = [];
  console.error = (...a) => lines.push(a.join(" "));
  try {
    for (const [answer, status, code] of cases) {
      const s = setup({ answer });
      const room = await s.openRoom();
      const r = await room.send("A", secret);
      assert.equal(r.status, status, code);
      assert.equal(r.data.error, code);
      assert.ok(!JSON.stringify(r.data).includes(secret) && !JSON.stringify(r.data).includes("test-key"), code);
      assert.equal((await room.view("A")).data.yourDraft, null);
    }
  } finally { console.error = log; }
  assert.ok(!lines.join("\n").includes(secret) && !lines.join("\n").includes("test-key"), "logs hold no message text");
});

test("only allowed sites can call the API from a browser", async () => {
  const s = setup({ answer: echo });
  const ok = await s.api("GET", "/api/health", { headers: { origin: "https://site.test" } });
  assert.equal(ok.headers.get("access-control-allow-origin"), "https://site.test");
  const bad = await s.api("GET", "/api/health", { headers: { origin: "https://elsewhere.test" } });
  assert.equal(bad.status, 403);
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
  assert.equal((await s.api("OPTIONS", "/api/rooms", { headers: { origin: "https://site.test" } })).status, 204);
  assert.equal((await s.api("GET", "/api/nothing")).status, 404);
  assert.equal((await s.api("POST", "/api/rooms")).status, 415);
});

test("the address limiter is used when it is bound", async () => {
  const keys = [];
  const s = setup({ answer: echo, env: { ADDRESS_LIMITER: { limit: async ({ key }) => { keys.push(key); return { success: false }; } } } });
  const r = await s.api("POST", "/api/rooms", { body: { pilotCode: "pilot", agreed: true }, headers: { "cf-connecting-ip": "203.0.113.9" } });
  assert.equal(r.status, 429);
  assert.deepEqual(keys, ["203.0.113.9"]);
});

/* The integrity check itself: each fault must be caught, including a dishonest log. */

const raw = "Taxes are too high. I lost my shop in the spring. You're a fool if you can't see that.";
const good = () => ({
  civil_version: "Taxes are too high. I lost my shop in the spring. I think you're wrong not to see that.",
  ledger: [
    { id: "a", original: "Taxes are too high.", kind: "claim" },
    { id: "b", original: "I lost my shop in the spring.", kind: "experience" },
    { id: "c", original: "You're a fool if you can't see that.", kind: "claim" },
  ],
  trace: [
    { ledger_id: "a", action: "kept", civil_words: "Taxes are too high.", reason: "" },
    { ledger_id: "b", action: "kept", civil_words: "I lost my shop in the spring.", reason: "" },
    { ledger_id: "c", action: "restated", civil_words: "I think you're wrong not to see that.", reason: "The name went." },
  ],
});
const codes = (r, text = raw) => checkIntegrity(text, r).problems.map((p) => p.code);

test("integrity: a faithful translation passes", () => assert.deepEqual(codes(good()), []));

test("integrity: curly quotes and spacing don't cause false alarms", () => {
  assert.deepEqual(codes(good(), raw.replace(/'/g, "\u2019").replace(". I", ".  I")), []);
});

test("integrity: each kind of fault is caught", () => {
  const faults = {
    hedge_added: (r) => { r.civil_version = r.civil_version.replace("are too", "are perhaps too"); r.trace[0].civil_words = "Taxes are perhaps too high."; },
    raw_part_not_covered: (r) => { r.ledger.splice(1, 1); r.trace.splice(1, 1); r.civil_version = r.civil_version.replace("I lost my shop in the spring. ", ""); },
    removed_a_claim: (r) => { r.trace[1] = { ledger_id: "b", action: "removed", civil_words: "", reason: "x" }; r.civil_version = r.civil_version.replace("I lost my shop in the spring. ", ""); },
    civil_part_not_covered: (r) => { r.civil_version = r.civil_version.replace("I lost", "Both sides have a point. I lost"); },
    ledger_quote_not_in_raw: (r) => { r.ledger[0].original = "Taxes are a little high."; },
    trace_quote_not_in_civil: (r) => { r.trace[0].civil_words = "Taxes are far too high."; },
    ledger_item_not_traced: (r) => { r.trace.splice(1, 1); },
    change_without_reason: (r) => { r.trace[2].reason = " "; },
    change_called_kept: (r) => { r.trace[2].action = "kept"; r.trace[2].reason = ""; },
    number_added: (r) => { r.civil_version = r.civil_version.replace("too high", "40 percent too high"); },
    link_added: (r) => { r.civil_version += " See https://example.test/x"; },
    insult_left_in: (r) => { r.civil_version = r.civil_version.replace("you're wrong", "you're an idiot"); },
    longer_than_raw: (r) => { r.civil_version += " word".repeat(40); },
    empty_civil_version: (r) => { r.civil_version = ""; },
  };
  for (const [code, breakIt] of Object.entries(faults)) {
    const r = good();
    breakIt(r);
    assert.ok(codes(r).includes(code), `${code} not caught, got ${codes(r)}`);
  }
});

test("integrity: reported speech is testimony, so it isn't an insult to the reader", () => {
  const t = "A moderator called me an idiot for asking.";
  const r = { civil_version: t, ledger: [{ id: "a", original: t, kind: "experience" }], trace: [{ ledger_id: "a", action: "kept", civil_words: t, reason: "" }] };
  assert.deepEqual(codes(r, t), []);
});

test("integrity: a claim dropped from the middle of a sentence is caught", () => {
  const text = "Rents are too high and my landlord has ignored the broken heat all winter.";
  const r = { civil_version: "Rents are too high.", ledger: [{ id: "a", original: "Rents are too high", kind: "claim" }], trace: [{ ledger_id: "a", action: "kept", civil_words: "Rents are too high.", reason: "" }] };
  assert.deepEqual(checkIntegrity(text, r).problems, [{ code: "raw_part_not_covered", detail: "and my landlord has ignored the broken heat all winter." }]);
});

test("a change the model calls kept still shows in the author's list", () => {
  const r = good();
  r.trace[0] = { ledger_id: "a", action: "kept", civil_words: "Taxes are a little high.", reason: "" };
  r.civil_version = r.civil_version.replace("too high", "a little high");
  assert.ok(codes(r).includes("change_called_kept"));
  assert.deepEqual(whatChanged(r)[0], { action: "restated", before: "Taxes are too high.", after: "Taxes are a little high.", why: "Reworded." });
});

test("the change log is computed, so it lists every change", () => {
  assert.deepEqual(whatChanged(good()), [{ action: "restated", before: "You're a fool if you can't see that.", after: "I think you're wrong not to see that.", why: "The name went." }]);
});
