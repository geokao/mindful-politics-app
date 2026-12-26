// Deterministic checks on a translation. No model involved.
//
// The December test found that small softenings slip past a tired author, and that a dishonest
// "what I took out" list can hide real changes. So the change log shown to the author is COMPUTED
// here from the ledger and the trace, and code checks that both account for every sentence.
//
// What this can prove: every sentence is accounted for, quotes are exact, anything reworded is
// listed, and no hedge, number, or link was slipped in. What it can't prove: that a restatement means the same thing. That
// still needs the author's "yes, exactly" and human review of samples.

const HEDGES = [
  "maybe", "perhaps", "possibly", "might", "somewhat", "arguably", "sort of", "kind of",
  "it seems", "it could be", "some would say", "some might say", "to some extent", "a bit",
];

// Words that should never survive into a delivered message as a name for a person or group.
const INSULTS =
  /\b(idiots?|morons?|imbeciles?|libtards?|magats?|sheeple|scumbags?|scum|vermin|subhumans?|degenerates?|assholes?|bastards?|fuck\w*|bullshit)\b/i;

// "He called me an idiot" is testimony, and so are quoted words. Those are not insults to the reader.
const REPORTED = /\bcall(?:ed|ing|s)?\s+(?:me|us|him|her|them|my\s+\w+)\s+(?:an?\s+)?\S+|"[^"]*"/gi;

// Kinds that may be removed outright. Everything else must be kept or restated.
const REMOVABLE = new Set(["jab", "instruction_to_ai"]);

export function normalize(text) {
  return String(text || "")
    .normalize("NFC")
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// Sentence ranges [start, end) inside an already-normalized string.
export function sentenceRanges(norm) {
  const ranges = [];
  const re = /[^.!?]+(?:[.!?]+["')\]]*|$)/g;
  let m;
  let start = null;
  while ((m = re.exec(norm))) {
    if (start === null) start = m.index;
    const end = m.index + m[0].length;
    const next = norm[end];
    if (next === undefined || next === " ") {
      ranges.push([start, end]);
      start = null;
    }
  }
  if (start !== null) ranges.push([start, norm.length]);
  return ranges.filter(([a, b]) => /[a-z0-9\u00C0-\uFFFF]/.test(norm.slice(a, b)));
}

export function wordCount(text) {
  return (String(text || "").match(/\S+/g) || []).length;
}

function countOf(haystack, needle) {
  const re = new RegExp(`\\b${needle.replace(/ /g, "\\s+")}\\b`, "g");
  return (haystack.match(re) || []).length;
}

function allSpans(norm, quote) {
  const spans = [];
  if (!quote) return spans;
  let i = norm.indexOf(quote);
  while (i !== -1) {
    spans.push([i, i + quote.length]);
    i = norm.indexOf(quote, i + 1);
  }
  return spans;
}

// Words that carry no claim, so gaining or losing one is not a change of meaning.
// "not", "all", "every", "only", and the like are deliberately absent.
const SMALL = new Set(("a an the and but so or that this these those it it's its is was are were be been am " +
  "have has had do does did to of in on at for with as by just then than there their").split(" "));
function contentWords(text) {
  return (normalize(text).match(/[a-z0-9\u00C0-\uFFFF]+(?:'[a-z]+)?/g) || []).filter((w) => !SMALL.has(w));
}

// An entry can be called "kept" only when both sides hold the same content words.
export function reworded(original, civilWords) {
  const a = new Set(contentWords(original));
  const b = new Set(contentWords(civilWords));
  return [...a].some((w) => !b.has(w)) || [...b].some((w) => !a.has(w));
}

// The parts of a text that no quote accounts for: whole sentences, and long stretches inside one.
const LONG_STRETCH = 5; // content words
function uncovered(norm, spans) {
  const sorted = [...spans].sort((a, b) => a[0] - b[0]);
  const missing = [];
  for (const [start, end] of sentenceRanges(norm)) {
    let at = start;
    const gaps = [];
    for (const [a, b] of sorted) {
      if (b <= at || a >= end) continue;
      if (a > at) gaps.push([at, a]);
      at = Math.max(at, b);
    }
    const whole = at === start && !gaps.length;
    if (at < end) gaps.push([at, end]);
    for (const [a, b] of gaps) {
      const text = norm.slice(a, b).trim();
      if (whole || contentWords(text).length >= LONG_STRETCH) missing.push(text);
    }
  }
  return missing;
}

// alsoTheirs: more words by the same author (a correction). Quotes, numbers, and hedges may come
// from there, but it doesn't have to be covered.
// Returns { ok, problems: [{ code, detail }] }
export function checkIntegrity(rawMessage, result, alsoTheirs = "") {
  const problems = [];
  const add = (code, detail) => problems.push({ code, detail });
  const raw = normalize(rawMessage);
  const theirs = normalize(`${rawMessage}\n${alsoTheirs}`);
  const civil = normalize(result.civil_version);

  if (!civil) add("empty_civil_version", "There is no civil version.");

  // 1. Every ledger quote is real, and together they cover the raw message.
  const rawSpans = [];
  const byId = new Map();
  for (const item of result.ledger || []) {
    byId.set(item.id, item);
    const spans = allSpans(raw, normalize(item.original));
    if (!spans.length && !theirs.includes(normalize(item.original))) add("ledger_quote_not_in_raw", item.original);
    rawSpans.push(...spans);
  }
  for (const text of uncovered(raw, rawSpans)) add("raw_part_not_covered", text);

  // 2. Every ledger item is traced, and together the traces cover the civil version.
  const traced = new Set();
  const civilSpans = [];
  for (const t of result.trace || []) {
    const item = byId.get(t.ledger_id);
    if (!item) {
      add("trace_without_ledger_item", t.ledger_id);
      continue;
    }
    traced.add(t.ledger_id);
    if (t.action === "removed") {
      if (!REMOVABLE.has(item.kind)) add("removed_a_claim", item.original);
    } else {
      const spans = allSpans(civil, normalize(t.civil_words));
      if (!spans.length) add("trace_quote_not_in_civil", t.civil_words || item.original);
      civilSpans.push(...spans);
    }
    if (t.action !== "kept" && !String(t.reason || "").trim()) add("change_without_reason", item.original);
    if (t.action === "kept" && reworded(item.original, t.civil_words)) add("change_called_kept", item.original);
  }
  for (const id of byId.keys()) if (!traced.has(id)) add("ledger_item_not_traced", byId.get(id).original);
  for (const text of uncovered(civil, civilSpans)) add("civil_part_not_covered", text);

  // 3. Nothing was slipped in.
  for (const h of HEDGES) if (countOf(civil, h) > countOf(theirs, h)) add("hedge_added", h);
  const rawNumbers = new Set(theirs.match(/\d+(?:[.,]\d+)*/g) || []);
  for (const n of civil.match(/\d+(?:[.,]\d+)*/g) || []) if (!rawNumbers.has(n)) add("number_added", n);
  for (const u of civil.match(/\b(?:https?:\/\/|www\.)\S+/g) || []) if (!theirs.includes(u)) add("link_added", u);

  // 4. Nothing hurtful was left in, and it did not grow.
  const insult = civil.replace(REPORTED, " ").match(INSULTS);
  if (insult) add("insult_left_in", insult[0]);
  const rawWords = wordCount(rawMessage) + wordCount(alsoTheirs);
  const limit = rawWords + 10; // The prompt aims for no longer, and allows ten words of room
  if (wordCount(result.civil_version) > limit) {
    add("longer_than_raw", `${wordCount(result.civil_version)} words, limit ${limit}`);
  }

  return { ok: problems.length === 0, problems };
}

// The "what changed" list the author sees. Built from the words themselves, so a change the model
// calls "kept" is listed too.
export function whatChanged(result) {
  const byId = new Map((result.ledger || []).map((i) => [i.id, i]));
  return (result.trace || [])
    .filter((t) => byId.has(t.ledger_id))
    .filter((t) => t.action !== "kept" || reworded(byId.get(t.ledger_id).original, t.civil_words))
    .map((t) => ({
      action: t.action === "removed" ? "removed" : "restated",
      before: byId.get(t.ledger_id).original,
      after: t.action === "removed" ? "" : t.civil_words,
      why: t.reason || "Reworded.",
    }));
}

// Plain words for the author when a check still fails after one retry.
export function problemsForAuthor(problems) {
  const words = {
    raw_part_not_covered: "This part of your message may be missing",
    ledger_item_not_traced: "This part of your message may be missing",
    removed_a_claim: "This was taken out, and it may be a point you want kept",
    civil_part_not_covered: "This line may say more than you did",
    hedge_added: "This softening word was added",
    number_added: "This number was not in your message",
    link_added: "This link was not in your message",
    longer_than_raw: "This version is longer than yours",
  };
  return problems
    .filter((p) => words[p.code])
    .map((p) => ({ note: words[p.code], detail: p.detail }));
}

// Problems that must never reach the reader, even if the author says yes.
export function blocksDelivery(problems) {
  return problems.some((p) => p.code === "insult_left_in" || p.code === "empty_civil_version" || p.code === "link_added");
}
