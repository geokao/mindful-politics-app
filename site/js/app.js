// Page behavior. No network calls, no storage, no innerHTML.
(function () {
  "use strict";

  const { topics } = globalThis.MPScenarios;
  const Sandbox = globalThis.MPSandbox;
  const Shared = globalThis.MPShared;

  const $ = (id) => document.getElementById(id);

  // el("p", { class: "x" }, "text", childNode, ...)
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs || {})) {
      if (value === null || value === undefined || value === false) continue;
      if (name === "onclick") node.addEventListener("click", value);
      else node.setAttribute(name, value === true ? "" : String(value));
    }
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false || child === "") continue;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return node;
  }
  function fill(node, ...children) {
    while (node.firstChild) node.removeChild(node.firstChild);
    node.appendChild(el("div", {}, ...children));
  }
  const show = (node, visible) => {
    if (visible) node.removeAttribute("hidden");
    else node.setAttribute("hidden", "");
  };

  /* ------------------------------ Views ------------------------------ */

  const VIEWS = ["talk", "try", "how"];
  function openView(name, moveFocus) {
    const view = VIEWS.includes(name) ? name : "talk";
    for (const v of VIEWS) show($(`view-${v}`), v === view);
    for (const link of document.querySelectorAll(".nav-link")) {
      if (link.getAttribute("data-view") === view) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (moveFocus) {
      window.scrollTo(0, 0);
      $(`${view}-title`).focus({ preventScroll: true });
    }
  }
  const viewFromHash = () => String(window.location.hash || "").replace("#", "");
  window.addEventListener("hashchange", () => {
    if (VIEWS.includes(viewFromHash())) openView(viewFromHash(), true);
  });

  /* -------------------------- Conversations -------------------------- */

  const state = { topic: null, turn: 0, version: "raw", answers: {} };
  const other = (seat) => (seat === "A" ? "B" : "A");
  const key = (i) => `${state.topic.id}:${i}`;
  const answerFor = (i) => state.answers[key(i)] || "waiting"; // waiting | asked | yes | fixed

  function deliveredText(i) {
    const t = state.topic.turns[i];
    return answerFor(i) === "fixed" || answerFor(i) === "asked" ? t.civil.replace(t.fix.from, t.fix.to) : t.civil;
  }
  const announce = (text) => { $("status").textContent = text; };

  function renderPicker() {
    const list = $("topic-list");
    for (const topic of topics) {
      list.appendChild(
        el("li", {},
          el("button", { type: "button", class: "topic", onclick: () => openTopic(topic) },
            el("span", { class: "topic-name" }, topic.title),
            el("span", { class: "topic-tension" }, topic.tension)
          )
        )
      );
    }
  }

  function openTopic(topic) {
    state.topic = topic;
    state.turn = 0;
    state.version = "raw";
    show($("picker"), false);
    show($("conversation"), true);
    $("topic-title").textContent = topic.title;
    const people = $("people");
    while (people.firstChild) people.removeChild(people.firstChild);
    for (const seat of ["A", "B"]) {
      people.appendChild(
        el("div", { class: `person seat-${seat.toLowerCase()}` },
          el("dt", {}, `Person ${seat}`),
          el("dd", {}, topic.people[seat].view))
      );
    }
    renderTurn(true);
  }

  function closeTopic() {
    state.topic = null;
    show($("conversation"), false);
    show($("picker"), true);
    window.scrollTo(0, 0);
    $("talk-title").focus({ preventScroll: true });
  }

  function restsOn(turn, forReader) {
    return el("dl", { class: "rests" },
      el("div", {}, el("dt", {}, forReader ? "Values" : "Values it rests on"), el("dd", {}, turn.rests.values.join(", "))),
      el("div", {}, el("dt", {}, forReader ? "Evidence" : "Evidence it rests on"), el("dd", {}, turn.rests.evidence.join(". ") + ".")));
  }

  function renderThread() {
    const list = $("thread-list");
    while (list.firstChild) list.removeChild(list.firstChild);
    show($("thread"), state.turn > 0);
    for (let i = 0; i < state.turn; i++) {
      const t = state.topic.turns[i];
      list.appendChild(
        el("li", { class: `bubble seat-${t.from.toLowerCase()}` },
          el("p", { class: "who" }, `Person ${t.from}`),
          el("p", {}, deliveredText(i)))
      );
    }
  }

  // The raw message with every changed phrase marked.
  function rawWithMarks(turn) {
    const spans = turn.ledger
      .filter(([, action]) => action !== "kept")
      .map(([, action, raw]) => ({ start: turn.raw.indexOf(raw), end: turn.raw.indexOf(raw) + raw.length, action }))
      .sort((a, b) => a.start - b.start);
    const out = [];
    let at = 0;
    for (const s of spans) {
      out.push(turn.raw.slice(at, s.start));
      out.push(el("mark", { class: s.action }, turn.raw.slice(s.start, s.end)));
      at = s.end;
    }
    out.push(turn.raw.slice(at));
    return out;
  }

  function whatChanged(turn) {
    const changed = turn.ledger.filter(([, action]) => action !== "kept");
    const kept = turn.ledger.filter(([, action]) => action === "kept");
    return el("section", { class: "panel" },
      el("h4", {}, "What changed"),
      el("ul", { class: "changes" },
        changed.map(([, action, raw, civil, why]) =>
          el("li", {},
            el("p", {}, el("strong", {}, action === "removed" ? "Removed: " : "Restated: "), why),
            el("p", { class: "before" }, el("span", { class: "tag" }, "Before"), raw),
            action === "removed" ? null : el("p", { class: "after" }, el("span", { class: "tag" }, "After"), civil)))),
      el("details", {},
        el("summary", {}, `Kept at full strength (${kept.length})`),
        el("ul", { class: "kept" }, kept.map(([, , raw]) => el("li", {}, raw)))));
  }

  function confirmPanel(turn) {
    const author = `Person ${turn.from}`;
    const reader = `Person ${other(turn.from)}`;
    const answer = answerFor(state.turn);
    const setAnswer = (value, message) => () => {
      state.answers[key(state.turn)] = value;
      renderTurn(false);
      announce(message);
      $("confirm-title").focus({ preventScroll: true });
    };
    const yes = (value) =>
      el("button", { type: "button", class: "btn primary", onclick: setAnswer(value, `Delivered to ${reader}.`) }, "Yes, exactly");

    if (answer === "yes" || answer === "fixed") {
      return el("section", { class: "panel confirm done" },
        el("h4", { id: "confirm-title", tabindex: "-1" }, `Delivered to ${reader}`),
        el("p", {}, `${author} answered "Yes, exactly"${answer === "fixed" ? " after one correction" : ""}. ${reader} reads these words, the two lines below, and nothing else.`),
        restsOn(turn, true),
        el("button", { type: "button", class: "btn quiet", onclick: setAnswer("waiting", "Answer cleared.") }, "Answer again"));
    }
    if (answer === "asked") {
      return el("section", { class: "panel confirm" },
        el("h4", { id: "confirm-title", tabindex: "-1" }, "Is this what you mean now?"),
        el("p", {}, `${author} answered "Not quite" and explained:`),
        el("blockquote", {}, turn.fix.said),
        el("p", {}, turn.fix.to ? "The new wording is marked above." : "That line is gone from the version above."),
        el("div", { class: "actions" },
          yes("fixed"),
          el("button", { type: "button", class: "btn", onclick: setAnswer("waiting", "The first version is back.") }, "Go back to the first version")));
    }
    return el("section", { class: "panel confirm" },
      el("h4", { id: "confirm-title", tabindex: "-1" }, `${author} checks before anything is sent`),
      restsOn(turn, false),
      el("p", { class: "underneath" }, el("span", { class: "tag" }, `Only ${author} sees this`), turn.underneath),
      el("p", { class: "ask" }, "Does this say what you mean?"),
      el("div", { class: "actions" },
        yes("yes"),
        el("button", { type: "button", class: "btn", onclick: setAnswer("asked", "Not quite. A correction was made.") }, "Not quite")));
  }

  function civilMessage(turn) {
    if (answerFor(state.turn) !== "asked" || !turn.fix.to) return [deliveredText(state.turn)];
    const at = turn.civil.indexOf(turn.fix.from);
    return [turn.civil.slice(0, at), el("ins", {}, turn.fix.to), turn.civil.slice(at + turn.fix.from.length)];
  }

  function card(title, rows, heading) {
    return el("section", { class: "card" },
      el(heading, {}, title),
      rows.map(([label, text]) => [el("p", { class: "card-label" }, label), el("p", {}, text)]));
  }

  function renderCards(node, you, them, heading) {
    fill(node, el("div", { class: "card-row" },
      card("About your side", [["The value at its strongest", you.value], ["Look closer", you.look]], heading),
      card("About their side", [["Their real concern", them.concern], ["Their strongest point", them.strongest]], heading)));
  }

  function renderTurn(moveFocus) {
    const turn = state.topic.turns[state.turn];
    const total = state.topic.turns.length;
    const last = state.turn === total - 1;
    const raw = state.version === "raw";
    const seat = turn.from.toLowerCase();

    renderThread();
    $("turn").setAttribute("class", `seat-${seat}`);
    $("turn-progress").textContent = `Message ${state.turn + 1} of ${total}`;
    $("turn-title").textContent = `Person ${turn.from} writes to Person ${other(turn.from)}`;
    $("show-raw").setAttribute("aria-pressed", String(raw));
    $("show-civil").setAttribute("aria-pressed", String(!raw));
    $("message").setAttribute("class", `message ${raw ? "raw" : "civil"}`);

    if (raw) {
      fill($("message"), el("p", {}, rawWithMarks(turn)));
      fill($("after-message"),
        el("p", { class: "hint" }, `Only Person ${turn.from} ever sees this version. Underlined words will be restated. Struck words will be removed.`),
        el("button", { type: "button", class: "btn primary wide", onclick: () => setVersion("civil") }, "See the translation"));
    } else {
      fill($("message"), el("p", {}, civilMessage(turn)));
      fill($("after-message"), confirmPanel(turn), whatChanged(turn));
    }

    $("cards-title").textContent = `Private to Person ${turn.from}`;
    renderCards($("cards"), turn.you, turn.them, "h5");

    const ending = $("ending");
    const finished = last && ["yes", "fixed"].includes(answerFor(state.turn));
    show(ending, finished);
    if (finished) renderEnding(ending);

    $("prev").disabled = state.turn === 0;
    $("next").textContent = last ? "Start again" : "Next message";
    if (moveFocus) {
      $("turn-title").focus({ preventScroll: true });
      $("turn").scrollIntoView({ block: "start" });
    }
  }

  function renderEnding(node) {
    const end = state.topic.end;
    const person = (seat) =>
      el("div", { class: `person seat-${seat.toLowerCase()}` },
        el("h4", {}, `Person ${seat}`),
        el("p", { class: "card-label" }, "What I see more clearly about my own view"),
        el("p", {}, end[seat].self),
        el("p", { class: "card-label" }, "What I understand about theirs"),
        el("p", {}, end[seat].other));
    fill(node,
      el("h3", { id: "ending-title" }, "Where they are now"),
      el("p", {}, "They still disagree. Each can say why with more precision than when they started."),
      person("A"), person("B"),
      el("p", {}, el("strong", {}, "Still open: "), end.open));
  }

  function setVersion(version) {
    state.version = version;
    renderTurn(false);
    announce(version === "raw" ? "Showing the raw message." : "Showing the translation.");
    // The "See the translation" button is gone after this, so hand focus to the switch.
    $(version === "raw" ? "show-raw" : "show-civil").focus({ preventScroll: true });
  }
  function step(delta) {
    const total = state.topic.turns.length;
    if (delta > 0 && state.turn === total - 1) {
      for (let i = 0; i < total; i++) delete state.answers[key(i)];
      state.turn = 0;
    } else {
      state.turn = Math.max(0, Math.min(total - 1, state.turn + delta));
    }
    state.version = "raw";
    renderTurn(true);
  }

  /* ------------------------------ Sandbox ---------------------------- */

  const EXAMPLE_CODE = "k7f3a91c"; // The live version makes a new random code for every request.
  const picked = { topicId: "", sideId: "" };

  function option(value, label, selected) {
    return el("option", { value, selected: selected ? "selected" : null }, label);
  }
  function setOptions(select, options, value) {
    while (select.firstChild) select.removeChild(select.firstChild);
    options.forEach((o) => select.appendChild(option(o[0], o[1], o[0] === value)));
    select.value = value;
  }

  function highlighted(text, flags) {
    const out = [];
    let at = 0;
    for (const f of flags) {
      out.push(text.slice(at, f.start));
      out.push(el("mark", { class: `flag ${f.kind}` }, text.slice(f.start, f.end)));
      at = f.end;
    }
    out.push(text.slice(at));
    return out;
  }

  function flagList(flags) {
    const groups = Object.entries(Sandbox.KINDS)
      .map(([kind, info]) => ({ info, kind, words: [...new Set(flags.filter((f) => f.kind === kind).map((f) => f.text.trim()))] }))
      .filter((g) => g.words.length);
    if (!groups.length) return el("p", {}, "The local rules found no heat here. A civil message would go through almost untouched.");
    return el("ul", { class: "flags" }, groups.map((g) =>
      el("li", {},
        el("p", {}, el("mark", { class: `flag ${g.kind}` }, g.info.name), " ", g.words.map((w) => `"${w}"`).join(", ")),
        el("p", { class: "hint" }, `${g.info.what} ${g.info.then}`))));
  }

  function sketch(result) {
    const words = result.sentences.filter((s) => s.text);
    if (!words.length) return el("p", {}, "There is no claim here to carry yet. The live version would ask what you want them to understand.");
    return el("p", { class: "sketch" }, words.map((s) => [
      s.action === "needs-model"
        ? el("span", { class: "needs-model" }, `[The live version would restate this: "${s.raw}"]`)
        : s.action === "restated" ? el("ins", {}, s.text) : s.text,
      " ",
    ]));
  }

  function renderSandbox() {
    const text = $("raw-input").value;
    const result = Sandbox.analyze(text, picked);
    const out = $("sandbox-out");

    // The payload always updates, even for an empty box.
    $("user-payload").textContent = Shared.buildUserMessage({
      code: EXAMPLE_CODE,
      author: "A",
      topic: result.topic ? result.topic.name : "Not given",
      conversation: [],
      rawMessage: text.trim() || "(your message will appear here)",
    });

    show($("guess"), !result.empty && !result.hold);
    if (result.empty) {
      fill(out, el("p", { class: "hint" }, "The translation sketch will appear here."));
      return;
    }
    if (result.hold) {
      fill(out,
        el("section", { class: "panel hold" },
          el("h2", {}, result.hold === "hold_crisis" ? "Setting the politics aside" : "This would be stopped"),
          el("p", {}, result.holdText),
          el("p", { class: "hint" }, "A local rule matched certain words here, and it can be wrong. In the live version, nothing would be sent to the other person.")));
      return;
    }

    setOptions($("topic-select"),
      Sandbox.TOPICS.map((t) => [t.id, t.name]).concat([["other", Sandbox.GENERAL.name]]),
      result.topic ? result.topic.id : "other");
    setOptions($("side-select"),
      [["", "Can't tell from the words"]].concat(result.topic ? result.topic.sides.map((s) => [s.id, s.name]) : []),
      result.side ? result.side.id : "");
    $("guess-line").textContent = picked.topicId || picked.sideId
      ? "Using your choice."
      : "This is a guess from the words you used. Change it if it's wrong.";

    const cards = el("div", {});
    renderCards(cards, result.cards.you, result.cards.them, "h3");
    fill(out,
      el("section", { class: "panel" },
        el("h2", {}, "1. What the rules noticed"),
        el("p", { class: "message raw" }, highlighted(text, result.flags)),
        flagList(result.flags)),
      el("section", { class: "panel" },
        el("h2", {}, "2. A sketch of the translation"),
        el("dl", { class: "rests" },
          el("div", {}, el("dt", {}, "Core concern and value"),
            el("dd", {}, result.side ? result.side.value : "Pick your side above, and it will show here."))),
        sketch(result),
        el("p", { class: "hint" }, "Marked words were changed by a rule. Real translation needs a model, and it would read more naturally than this."),
        el("p", { class: "card-label" }, result.questions.length > 1 ? "Evidence questions, for you alone" : "Evidence question, for you alone"),
        el("ul", {}, result.questions.map((q) => el("li", {}, q)))),
      el("section", { class: "cards" },
        el("h2", {}, "3. Your two private cards"),
        cards));
  }

  function setupSandbox() {
    const input = $("raw-input");
    for (const example of Sandbox.EXAMPLES) {
      $("examples").appendChild(
        el("button", { type: "button", class: "chip", onclick: () => {
          input.value = example.text;
          picked.topicId = picked.sideId = "";
          renderSandbox();
          $("sandbox-status").textContent = `Example loaded: ${example.name}. The sketch is below the text box.`;
        } }, example.name));
    }
    input.addEventListener("input", () => { picked.topicId = picked.sideId = ""; renderSandbox(); });
    $("topic-select").addEventListener("change", () => {
      picked.topicId = $("topic-select").value;
      picked.sideId = "";
      renderSandbox();
    });
    $("side-select").addEventListener("change", () => {
      picked.topicId = $("topic-select").value;
      picked.sideId = $("side-select").value;
      renderSandbox();
    });
    $("system-payload").textContent = Shared.SYSTEM_PROMPT;
    $("schema-payload").textContent = JSON.stringify(Shared.OUTPUT_SCHEMA, null, 2);
    $("copy-payload").addEventListener("click", copyPayload);
    renderSandbox();
  }

  function copyPayload() {
    const text = `${Shared.SYSTEM_PROMPT}\n\n# Output schema (JSON)\n\n${JSON.stringify(Shared.OUTPUT_SCHEMA)}\n\n---\n\n${$("user-payload").textContent}`;
    const done = (message) => { $("copy-status").textContent = message; };
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      done("Copying isn't available in this browser. You can select the text above instead.");
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => done("Copied. Paste it into an AI assistant to see a live translation."),
      () => done("Copying was blocked. You can select the text above instead.")
    );
  }

  /* ------------------------------ Start ------------------------------ */

  renderPicker();
  $("change-topic").addEventListener("click", closeTopic);
  $("show-raw").addEventListener("click", () => setVersion("raw"));
  $("show-civil").addEventListener("click", () => setVersion("civil"));
  $("prev").addEventListener("click", () => step(-1));
  $("next").addEventListener("click", () => step(1));
  setupSandbox();
  openView(viewFromHash(), false);
})();
