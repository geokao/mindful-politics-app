// Holds the scripted demos to the production integrity check, and reports left/right symmetry.
import test from "node:test";
import assert from "node:assert/strict";
import "../site/js/shared.js";
import "../site/js/scenarios.js";
import { checkIntegrity, wordCount, normalize } from "../worker/src/integrity.js";

const { topics } = globalThis.MPScenarios;
const { localSafetyCheck } = globalThis.MPShared;

const toResult = (turn) => ({
  civil_version: turn.civil,
  ledger: turn.ledger.map(([kind, , original], i) => ({ id: `c${i}`, kind, original })),
  trace: turn.ledger.map(([, action, , civil_words, reason], i) => ({
    ledger_id: `c${i}`, action, civil_words, reason: reason || "",
  })),
});
const each = (fn) => topics.forEach((t) => t.turns.forEach((turn, i) => fn(turn, `${t.id} turn ${i + 1}`, t, i)));

test("five topics, at least four alternating turns, both people described", () => {
  assert.equal(topics.length, 5);
  for (const t of topics) {
    assert.ok(t.turns.length >= 4, t.id);
    t.turns.forEach((turn, i) => assert.equal(turn.from, i % 2 ? "B" : "A", `${t.id} ${i}`));
    assert.ok(t.people.A.view && t.people.B.view);
    for (const s of ["A", "B"]) assert.ok(t.end[s].self && t.end[s].other);
    assert.ok(t.end.open);
  }
});

test("left and right take turns opening the conversation", () => {
  const openers = topics.map((t) => t.people.A.lean);
  assert.equal(openers.filter((l) => l === "left").length, openers.filter((l) => l === "right").length);
});

test("every turn passes the same integrity check the Worker runs", () => {
  const failures = [];
  each((turn, where) => {
    const { problems } = checkIntegrity(turn.raw, toResult(turn));
    problems.forEach((p) => failures.push(`${where}: ${p.code}: ${p.detail}`));
  });
  assert.deepEqual(failures, []);
});

test("ledger entries marked kept really are kept, word for word", () => {
  const failures = [];
  // Punctuation and small joining words may differ. Content words may not.
  const small = new Set("and but so a an the some that this it it's stuff is was just has have come to means mean you own okay slap put on because be been get got".split(" "));
  const content = (s) => normalize(s).replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter((w) => w && !small.has(w));
  each((turn, where) => {
    for (const [, action, raw, civil] of turn.ledger) {
      if (action !== "kept") continue;
      const c = new Set(content(civil));
      const missing = content(raw).filter((w) => !c.has(w));
      if (missing.length) failures.push(`${where}: "${raw}" lost: ${missing.join(", ")}`);
    }
  });
  assert.deepEqual(failures, []);
});

test("ledger quotes do not overlap, so the raw view can highlight them", () => {
  const failures = [];
  each((turn, where) => {
    const spans = turn.ledger.map(([, , raw]) => {
      const i = turn.raw.indexOf(raw);
      if (i < 0) failures.push(`${where}: not verbatim: ${raw}`);
      return [i, i + raw.length, raw];
    }).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < spans.length; i++) {
      if (spans[i][0] < spans[i - 1][1]) failures.push(`${where}: overlap: ${spans[i][2]}`);
    }
  });
  assert.deepEqual(failures, []);
});

test("each turn has both private cards, an underneath question, and a usable correction", () => {
  each((turn, where) => {
    assert.ok(turn.you.value && turn.you.look, where);
    assert.ok(turn.them.concern && turn.them.strongest, where);
    assert.match(turn.underneath, /\?$/, `${where}: a guess must be a question`);
    assert.ok(turn.rests.values.length && turn.rests.evidence.length, where);
    assert.equal(turn.civil.split(turn.fix.from).length, 2, `${where}: fix must match once`);
    assert.ok(turn.fix.said && turn.fix.from !== turn.fix.to, where);
    assert.ok(!/\b(I|my|your)\b/.test([...turn.rests.values, ...turn.rests.evidence].join(" ")), `${where}: both people read this line`);
    // Prompt rule: never tell the reader what they themselves know, want, or feel inside.
    assert.doesNotMatch(turn.civil, /\byou (?:secretly|really|just)?\s*(?:know|want to|care|resent|hate that|enjoy|love|fear)\b(?! what)/i, where);
  });
});

test("no statistics, years, or studies are cited anywhere in the demo", () => {
  const failures = [];
  each((turn, where) => {
    const all = JSON.stringify([turn.raw, turn.civil, turn.you, turn.them, turn.underneath, turn.fix]);
    if (/\d/.test(all)) failures.push(`${where}: contains a digit`);
    if (/\b(studies show|a study|percent|according to|university|journal)\b/i.test(all)) failures.push(`${where}: cites`);
  });
  assert.deepEqual(failures, []);
});

test("no raw demo message trips the threat or crisis hold", () => {
  each((turn, where) => assert.equal(localSafetyCheck(turn.raw), null, where));
});

test("left and right are treated alike (report, with loose limits)", (ctx) => {
  const tally = {};
  each((turn, where, topic) => {
    const lean = topic.people[turn.from].lean;
    const t = (tally[lean] ||= { turns: 0, kept: 0, restated: 0, removed: 0, raw: 0, civil: 0 });
    t.turns++;
    turn.ledger.forEach(([, action]) => t[action]++);
    t.raw += wordCount(turn.raw);
    t.civil += wordCount(turn.civil);
  });
  for (const [lean, t] of Object.entries(tally)) {
    const total = t.kept + t.restated + t.removed;
    t.changedShare = +((t.restated + t.removed) / total).toFixed(2);
    t.lengthRatio = +(t.civil / t.raw).toFixed(2);
    ctx.diagnostic(`${lean}: ${JSON.stringify(t)}`);
  }
  assert.equal(tally.left.turns, tally.right.turns);
  assert.ok(Math.abs(tally.left.changedShare - tally.right.changedShare) <= 0.1, "changed share differs too much");
  assert.ok(Math.abs(tally.left.lengthRatio - tally.right.lengthRatio) <= 0.1, "length ratio differs too much");
});
