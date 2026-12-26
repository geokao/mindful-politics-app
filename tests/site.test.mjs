// Loads the real page into a tiny DOM and uses it the way a visitor would.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "./mini-dom.mjs";
import { buildUserMessage } from "../shared/payload.mjs";
import { SYSTEM_PROMPT } from "../worker/src/generated/shared.js";

const site = join(dirname(fileURLToPath(import.meta.url)), "../site");
const html = readFileSync(join(site, "index.html"), "utf8");
const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : [p];
});

function loadPage(hash = "") {
  const document = parse(html);
  const windowListeners = {};
  const copied = [];
  const window = {
    location: { hash },
    scrollTo() {},
    addEventListener: (t, fn) => { windowListeners[t] = fn; },
  };
  const navigator = { clipboard: { writeText: async (t) => { copied.push(t); } } };
  const context = vm.createContext({ document, window, navigator });
  for (const s of document.find((e) => e.tagName === "script")) {
    vm.runInContext(readFileSync(join(site, s.getAttribute("src")), "utf8"), context, { filename: s.getAttribute("src") });
  }
  const $ = (id) => document.getElementById(id);
  const button = (text) => {
    const isShown = (e) => { for (let n = e; n; n = n.parentNode) if (n.attributes?.has("hidden")) return false; return true; };
    const found = document.find((e) => e.tagName === "button" && isShown(e) && e.textContent.trim() === text);
    assert.equal(found.length, 1, `expected one visible button "${text}", found ${found.length}`);
    return found[0];
  };
  return { document, window, windowListeners, context, copied, $, button, topics: context.MPScenarios.topics };
}

test("the page is self-contained: relative paths, no network, no storage, no unsafe HTML", () => {
  for (const f of files(site)) {
    const name = relative(site, f);
    const text = readFileSync(f, "utf8");
    if (name === "js/shared.js") continue; // holds the prompt text, checked below
    const urls = (text.match(/https?:\/\/[^\s"')]+/g) || []).filter((u) => !u.startsWith("http://www.w3.org/2000/svg"));
    assert.deepEqual(urls, [], name);
    assert.ok(!/\b(fetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|localStorage|sessionStorage|document\.cookie)/.test(text), name);
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/.test(text.replace(/no innerHTML/g, "")), name);
  }
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(!m[1].startsWith("/"), `absolute path would break under /mindful-politics-app/: ${m[1]}`);
    if (!/^(#|data:)/.test(m[1])) assert.ok(statSync(join(site, m[1])).isFile(), m[1]);
  }
  assert.match(html, /Content-Security-Policy[^>]*connect-src 'none'/);
});

test("labels, ids, and headings are sound", () => {
  const { document, $ } = loadPage();
  const ids = document.find((e) => e.getAttribute("id")).map((e) => e.getAttribute("id"));
  assert.equal(new Set(ids).size, ids.length, "duplicate ids");
  for (const e of document.find(() => true)) {
    for (const attr of ["for", "aria-labelledby", "aria-describedby"]) {
      const ref = e.getAttribute(attr);
      if (ref) assert.ok($(ref) || ref === "ending-title", `${attr} points to missing #${ref}`);
    }
    if (["textarea", "select"].includes(e.tagName)) {
      assert.ok(document.find((l) => l.tagName === "label" && l.getAttribute("for") === e.getAttribute("id")).length, e.getAttribute("id"));
    }
    if (e.tagName === "button") assert.ok(e.textContent.trim() || e.getAttribute("id"), "empty button");
  }
  for (const v of ["talk", "try", "how"]) {
    const levels = $(`view-${v}`).find((e) => /^h[1-6]$/.test(e.tagName)).map((e) => +e.tagName[1]);
    assert.equal(levels.filter((l) => l === 1).length, 1, `${v}: one h1`);
    levels.reduce((prev, l) => { assert.ok(l <= prev + 1, `${v}: heading jumps from h${prev} to h${l}`); return l; }, 0);
  }
});

test("every topic can be walked end to end on both paths", () => {
  for (const path of ["Yes, exactly", "Not quite"]) {
    const page = loadPage();
    const { $, button, topics } = page;
    for (const topic of topics) {
      button(topic.title + topic.tension).click();
      assert.equal($("topic-title").textContent, topic.title);
      assert.ok($("picker").attributes.has("hidden"));
      topic.turns.forEach((turn, i) => {
        const where = `${topic.id} ${i + 1} (${path})`;
        // Raw first
        assert.equal($("message").textContent, turn.raw, where);
        assert.equal($("show-raw").getAttribute("aria-pressed"), "true", where);
        // Cards are on every message, in both versions
        for (const s of [turn.you.value, turn.you.look, turn.them.concern, turn.them.strongest]) {
          assert.ok($("cards").textContent.includes(s), where);
        }
        assert.equal($("cards-title").textContent, `Private to Person ${turn.from}`);
        button("Mindful translation delivered").click();
        assert.equal($("message").textContent, turn.civil, where);
        const after = $("after-message").textContent;
        assert.ok(after.includes(turn.underneath), where);
        for (const [, action, raw, , why] of turn.ledger) {
          assert.ok(after.includes(raw), `${where}: ledger row missing`);
          if (action !== "kept") assert.ok(after.includes(why), `${where}: reason missing`);
        }
        let expected = turn.civil;
        if (path === "Not quite") {
          button("Not quite").click();
          expected = turn.civil.replace(turn.fix.from, turn.fix.to);
          assert.ok($("after-message").textContent.includes(turn.fix.said), where);
          assert.equal($("message").textContent, expected, where);
        }
        button("Yes, exactly").click();
        assert.equal($("message").textContent, expected, where);
        assert.ok($("confirm-title").textContent.startsWith("Delivered to Person"), where);
        // The thread shows only delivered words
        if (i < topic.turns.length - 1) {
          button("Next message").click();
          const thread = $("thread-list").textContent;
          assert.ok(thread.includes(expected), `${where}: delivered text missing from the thread`);
          for (const secret of [turn.raw, turn.underneath, turn.you.look, turn.them.strongest]) {
            assert.ok(!thread.includes(secret), `${where}: private text leaked into the thread`);
          }
        }
      });
      assert.ok($("ending").visibleText.includes(topic.end.open), topic.id);
      // Back works, and going back keeps the thread in step
      button("Back").click();
      assert.equal($("turn-progress").textContent, `Message 3 of ${topic.turns.length}`);
      assert.equal($("thread-list").childNodes.length, 2);
      button("Choose another conversation").click();
      assert.ok(!$("picker").attributes.has("hidden"));
    }
  }
});

test("Back is off on the first message, and Start again clears the answers", () => {
  const { $, button, topics } = loadPage();
  button(topics[0].title + topics[0].tension).click();
  assert.equal($("prev").disabled, true);
  for (let i = 0; i < 3; i++) button("Next message").click();
  button("Mindful translation delivered").click();
  button("Yes, exactly").click();
  button("Start again").click();
  assert.equal($("turn-progress").textContent, "Message 1 of 4");
  assert.ok($("ending").attributes.has("hidden"));
});

test("sandbox: typing updates the highlights, the sketch, the cards, and the exact payload", () => {
  const { $, document, context } = loadPage("#try");
  assert.ok(!$("view-try").attributes.has("hidden") && $("view-talk").attributes.has("hidden"));
  const input = $("raw-input");
  input.value = "You people just want open borders so you can win elections. <b>Everyone knows</b> it!";
  input.dispatch("input");
  const out = $("sandbox-out");
  assert.ok(out.textContent.includes("I believe your side wants open borders"));
  assert.ok(out.textContent.includes("<b>Everyone knows</b>"), "markup is shown as text");
  assert.equal(out.find((e) => e.tagName === "b").length, 0, "typed markup never becomes an element");
  assert.ok(out.find((e) => e.hasClass("motive")).length && out.find((e) => e.hasClass("shaky")).length);
  const own = out.find((e) => e.hasClass("card"))[0].textContent;
  assert.ok(own.includes("Order and fairness"), "card matches the enforcement side");
  assert.equal(
    $("user-payload").textContent,
    buildUserMessage({ code: "k7f3a91c", author: "A", topic: "Immigration and the border", conversation: [], rawMessage: input.value }),
    "the payload on the page is what the Worker's own builder produces"
  );
  assert.equal($("system-payload").textContent, SYSTEM_PROMPT);
  assert.deepEqual(JSON.parse($("schema-payload").textContent), JSON.parse(JSON.stringify(context.MPShared.OUTPUT_SCHEMA)));
  // The visitor can overrule the guess
  $("side-select").value = "welcome";
  $("side-select").dispatch("change");
  assert.ok($("sandbox-out").find((e) => e.hasClass("card"))[0].textContent.includes("Mercy and dignity"));
  assert.ok(document.find((e) => e.tagName === "strong").some((e) => e.textContent === "This is a local demonstration, with no AI call."));
});

test("sandbox: every example works, and threats and crisis messages are held", async () => {
  const { $, context, button, copied } = loadPage("#try");
  for (const ex of context.MPSandbox.EXAMPLES) {
    button(ex.name).click();
    assert.equal($("raw-input").value, ex.text);
    assert.ok($("sandbox-out").textContent.includes("A sketch of the translation"), ex.name);
    assert.ok($("side-select").value, `${ex.name}: the side guess should work for our own examples`);
    assert.ok($("user-payload").textContent.includes(ex.text), ex.name);
  }
  const type = (t) => { $("raw-input").value = t; $("raw-input").dispatch("input"); return $("sandbox-out").textContent; };
  assert.match(type("I'm going to kill you"), /This would be stopped/);
  assert.match(type("I don't want to be here anymore"), /988/);
  assert.match(type(""), /will appear here/);
  assert.doesNotMatch(type("This policy is killing us"), /stopped/);
  $("copy-payload").click();
  await new Promise((r) => setImmediate(r));
  assert.equal(copied.length, 1);
  assert.ok(copied[0].startsWith(SYSTEM_PROMPT) && copied[0].includes("This policy is killing us"));
});

test("sandbox examples carry heat from opposite sides in equal number", () => {
  const { context } = loadPage();
  const sides = context.MPSandbox.EXAMPLES.map((e) => context.MPSandbox.analyze(e.text).side.id);
  assert.deepEqual([...sides].sort(), ["build", "enforce", "market", "open", "protect", "protect-work", "public", "welcome"]);
});

test("sandbox: mirrored insults get mirrored treatment", () => {
  const { context } = loadPage();
  const run = (t) => context.MPSandbox.analyze(t).sentences.map((s) => s.action).join();
  for (const [left, right] of [
    ["You're a fascist.", "You're a communist."],
    ["You people just want to rig elections.", "You people just want to rig the courts."],
    ["You're brainwashed.", "You're a bunch of sheep."],
    ["Your side is evil.", "They're traitors."],
    ["You don't care about workers.", "You don't care about taxpayers."],
  ]) assert.equal(run(left), run(right), `${left} / ${right}`);
});

test("text contrast meets WCAG AA in light and dark", (ctx) => {
  const css = readFileSync(join(site, "css/styles.css"), "utf8");
  const vars = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
  const [light, dark] = [...css.matchAll(/:root\s*\{([^}]+)\}/g)].map((m) => vars(m[1]));
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const text = [["text", "bg"], ["text", "surface"], ["muted", "bg"], ["muted", "surface"], ["muted", "raw-bg"], ["muted", "hold-bg"],
    ["text", "a-bg"], ["text", "b-bg"], ["text", "raw-bg"], ["text", "hold-bg"], ["accent", "bg"], ["accent", "surface"],
    ["on-accent", "accent"], ["mark-text", "mark-bg"], ["ins-text", "ins-bg"]];
  const edges = [["control-line", "bg"], ["control-line", "surface"], ["focus", "bg"], ["focus", "surface"]];
  for (const [name, t] of [["light", light], ["dark", dark]]) {
    let lowest = 99;
    for (const [a, b] of text) { const r = ratio(t[a], t[b]); lowest = Math.min(lowest, r); assert.ok(r >= 4.5, `${name} ${a} on ${b}: ${r.toFixed(2)}`); }
    for (const [a, b] of edges) { const r = ratio(t[a], t[b]); assert.ok(r >= 3, `${name} ${a} on ${b}: ${r.toFixed(2)}`); }
    ctx.diagnostic(`${name}: lowest text contrast ${lowest.toFixed(2)}`);
  }
});
