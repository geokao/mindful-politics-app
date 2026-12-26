// The model call. The provider is configuration, and the key lives only in a Worker secret.
//
//   LLM_PROVIDER   "anthropic" (default) | "openai-compatible" | "mock" (local development only)
//   LLM_MODEL      model id
//   LLM_BASE_URL   optional for anthropic, required for openai-compatible
//   LLM_API_KEY    secret: `wrangler secret put LLM_API_KEY`
//
// The request shapes below have been exercised against fake servers in the tests, not against a
// live API. Check them against the provider's current docs before the first real call.
import { SYSTEM_PROMPT, OUTPUT_SCHEMA } from "./generated/shared.js";
import { ApiError } from "./http.js";
import { mockTranslate } from "./mock.js";

const TIMEOUT_MS = 90_000;
const MAX_OUTPUT_TOKENS = 12_000;

export function modelStatus(env) {
  const provider = env.LLM_PROVIDER || "anthropic";
  if (provider === "mock") {
    return env.ENVIRONMENT === "local"
      ? { ready: true, provider }
      : { ready: false, provider, why: "The mock model only runs when ENVIRONMENT is \"local\"." };
  }
  if (provider !== "anthropic" && provider !== "openai-compatible") {
    return { ready: false, provider, why: "LLM_PROVIDER must be anthropic, openai-compatible, or mock." };
  }
  if (!env.LLM_API_KEY) return { ready: false, provider, why: "No LLM_API_KEY secret is set." };
  if (!env.LLM_MODEL) return { ready: false, provider, why: "LLM_MODEL is not set." };
  if (provider === "openai-compatible" && !env.LLM_BASE_URL) return { ready: false, provider, why: "LLM_BASE_URL is not set." };
  return { ready: true, provider };
}

export function requireModel(env) {
  const status = modelStatus(env);
  if (!status.ready) {
    throw new ApiError(503, "model_not_configured",
      `The translator isn't connected to an AI model yet. ${status.why} Your message was not saved or sent.`);
  }
  return status;
}

// Sends one user message and returns the parsed JSON object.
export async function callModel(env, userMessage, fetcher = fetch) {
  const { provider } = requireModel(env);
  if (provider === "mock") return mockTranslate(userMessage);

  const req = provider === "anthropic" ? anthropicRequest(env, userMessage) : openAiRequest(env, userMessage);
  let res;
  try {
    res = await fetcher(req.url, {
      method: "POST",
      headers: req.headers,
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(504, "model_unreachable", "The translator took too long to answer. Nothing was sent. Please try again.");
  }
  if (!res.ok) {
    // Log the status only. Provider error bodies can repeat the message text.
    console.error("model_http_error", res.status);
    const busy = res.status === 429 || res.status === 529;
    throw new ApiError(busy ? 503 : 502, busy ? "model_busy" : "model_error",
      busy ? "The translator is busy. Nothing was sent. Please try again in a minute."
           : "The translator had a problem. Nothing was sent. Please try again.");
  }
  return req.parse(await res.json());
}

function anthropicRequest(env, userMessage) {
  return {
    url: `${env.LLM_BASE_URL || "https://api.anthropic.com"}/v1/messages`,
    headers: {
      "content-type": "application/json",
      "x-api-key": env.LLM_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: {
      model: env.LLM_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      // The system prompt never changes, so it is marked for prompt caching.
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: userMessage }],
      output_config: { format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
    },
    parse(data) {
      if (data.stop_reason === "refusal") throw declined();
      if (data.stop_reason === "max_tokens") throw unreadable();
      return parseJson((data.content || []).filter((b) => b.type === "text").map((b) => b.text).join(""));
    },
  };
}

function openAiRequest(env, userMessage) {
  return {
    url: `${env.LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`,
    headers: { "content-type": "application/json", authorization: `Bearer ${env.LLM_API_KEY}` },
    body: {
      model: env.LLM_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      response_format: { type: "json_schema", json_schema: { name: "translation", strict: true, schema: OUTPUT_SCHEMA } },
    },
    parse(data) {
      const choice = (data.choices || [])[0] || {};
      if (choice.message && choice.message.refusal) throw declined();
      if (choice.finish_reason === "length") throw unreadable();
      return parseJson(choice.message ? choice.message.content : "");
    },
  };
}

const declined = () =>
  new ApiError(422, "model_declined", "The translator declined this message. Nothing was sent. You could try saying it another way.");
const unreadable = () =>
  new ApiError(502, "model_unreadable", "The translator's answer didn't come through whole. Nothing was sent. Please try again.");

function parseJson(text) {
  const t = String(text || "");
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  try {
    return shapeCheck(JSON.parse(t.slice(start, end + 1)));
  } catch {
    throw unreadable();
  }
}

const STATUSES = OUTPUT_SCHEMA.properties.status.enum;
const isText = (v) => typeof v === "string";
const isList = Array.isArray;

// Not every provider enforces the schema, so check what the rest of the code relies on.
export function shapeCheck(r) {
  const ok =
    r && STATUSES.includes(r.status) && isText(r.hold_message) && isText(r.civil_version) &&
    isList(r.ledger) && r.ledger.every((i) => i && isText(i.id) && isText(i.original) && isText(i.kind)) &&
    isList(r.trace) && r.trace.every((i) => i && isText(i.ledger_id) && isText(i.action) && isText(i.civil_words) && isText(i.reason)) &&
    r.rests_on && isList(r.rests_on.values) && isList(r.rests_on.evidence) &&
    r.private_notes && r.private_notes.about_your_side && r.private_notes.about_their_side &&
    r.private_notes.underneath && isList(r.private_notes.evidence_checks);
  if (!ok) throw new Error("shape");
  return r;
}
