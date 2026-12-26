// Local, rule-based sketch for the sandbox. No model and no network.
// It can spot patterns. It cannot understand meaning, and the page says so.
(function () {
  "use strict";

  const S = globalThis.MPShared;

  /* ---- What each topic's two positions care about ------------------- */

  const TOPICS = [
    {
      id: "immigration",
      name: "Immigration and the border",
      words: /\b(borders?|immigra\w*|illegals?|migrants?|asylum|deport\w*|undocumented|refugees?|visa|citizenship|ICE|cartels?)\b/gi,
      question: "What would the best data show about who is arriving here, how, and what happens to their cases?",
      sides: [
        {
          id: "enforce", name: "Stronger enforcement",
          cues: /\b(illegals?|illegally|law|laws|crime|criminals?|cartels?|flood\w*|invasion|pouring|open borders|taxpayers?|secure|enforce\w*)\b/gi,
          value: "Order and fairness: rules should mean the same for everyone, and a country should decide who enters.",
          look: "Crossing between official entry points is illegal. Asking for asylum at an official crossing is legal. Which group does your point apply to?",
          concern: "Safety, order, and a say in who comes in.",
          strongest: "When cases take years to decide, a rule stops working as a rule, for the people waiting and for the towns near the border.",
        },
        {
          id: "welcome", name: "A fairer way in",
          cues: /\b(famil(?:y|ies)|kids|children|cages?|asylum seekers?|seeking asylum|refugees?|undocumented|cruel\w*|human|ICE|raids?|deport\w*|neighbou?rs?|torn)\b/gi,
          value: "Mercy and dignity: people who ran from danger deserve a fair hearing.",
          look: "Many asylum claims that reach a judge are not granted. What should happen after a fair hearing ends in a no?",
          concern: "Families who followed the process and could still be separated.",
          strongest: "Where legal routes are few and slow, more people turn to smugglers.",
        },
      ],
    },
    {
      id: "housing",
      name: "Housing, the economy, and government",
      words: /\b(rents?|renters?|landlords?|housing|tenants?|evict\w*|mortgage|tax(?:es|ed|payers?)?|billionaires?|welfare|minimum wage|inflation|market|capitalis\w*|socialis\w*|unions?)\b/gi,
      question: "What happened in places that already tried this, and to whom?",
      sides: [
        {
          id: "public", name: "More public action",
          cues: /\b(billionaires?|greed\w*|landlords?|corporat\w*|fair share|workers?|rent|cap|poor|inequality|living wage|the rich|evict\w*)\b/gi,
          value: "Fairness: work should be enough to live on.",
          look: "Rent limits help people stay put, and many economists expect them to shrink the supply over time. Who would your plan leave out?",
          concern: "People who do everything right and still can't keep a home.",
          strongest: "New supply takes years to build, and rent is due every month.",
        },
        {
          id: "market", name: "Fewer rules, more room to build",
          cues: /\b(taxes|taxpayers?|welfare|handouts?|free stuff|government|regulat\w*|permits?|small business|socialis\w*|freeloaders?|earn\w*|lazy|red tape)\b/gi,
          value: "Self-reliance: people should keep what they build.",
          look: "A small owner and a large investor hold very different power. Which one does your point describe?",
          concern: "Rules and taxes that punish the people doing the building.",
          strongest: "Economists with very different politics largely agree that where building is restricted, housing costs climb.",
        },
      ],
    },
    {
      id: "speech",
      name: "Free speech and online harm",
      words: /\b(censor\w*|free speech|speech|misinformation|disinformation|moderat\w*|platforms?|hate speech|cancel(?:l?ed|ling)?|banned|deplatform\w*|harass\w*|content|trolls?|posts?)\b/gi,
      question: "Which posts, removed by whom, and how often does the decision turn out to be wrong?",
      sides: [
        {
          id: "open", name: "Open speech first",
          cues: /\b(censor\w*|silenc\w*|banned|free speech|thought police|cancel\w*|woke|deplatform\w*|first amendment|opinions?)\b/gi,
          value: "Freedom to ask and to be wrong out loud.",
          look: "In the US, the First Amendment limits the government. A private platform can set its own rules. Which one is your complaint about?",
          concern: "Whoever holds the power to remove speech will one day be someone you distrust.",
          strongest: "Rules against harm are applied by people and software that make mistakes, often with no appeal.",
        },
        {
          id: "protect", name: "Protection from harm first",
          cues: /\b(hate|harass\w*|threats?|kids|misinformation|disinformation|violence|bigots?|racists?|harm\w*|lies|targeted)\b/gi,
          value: "Care for people who are targeted and driven out.",
          look: "Threats are already crimes in most places. Would a new rule help, or someone enforcing the old one?",
          concern: "Real people who are hounded until they go silent.",
          strongest: "Harassment removes speech too. A person driven offline has lost their voice.",
        },
      ],
    },
    {
      id: "healthcare",
      name: "Healthcare",
      words: /\b(health\s?care|insurance|insulin|hospitals?|medicare|medicaid|obamacare|doctors?|premiums?|deductibles?|vaccines?|single payer|medicine|patients?)\b/gi,
      question: "How do costs, waits, and results compare across countries for the same illness?",
      sides: [
        {
          id: "public-plan", name: "Public coverage for everyone",
          cues: /\b(human right|everyone|every other country|profits?|insulin|greed\w*|bankrupt\w*|die|dying|universal|single payer|the rich)\b/gi,
          value: "Care for the sick, whatever is in their bank account.",
          look: "Other wealthy countries cover nearly everyone in different ways. Some use one public plan, and some require regulated private insurance. Which are you asking for?",
          concern: "People who lose their medicine when they lose a job.",
          strongest: "The US spends more per person than other wealthy countries, and people here don't live longer for it.",
        },
        {
          id: "choice", name: "More choice and clear prices",
          cues: /\b(government|taxes|choice|choose|waits?|waiting|socialis\w*|bureaucra\w*|premiums?|freedom|mandates?|my own|pay for)\b/gi,
          value: "Choice: a person should be able to walk away from bad care.",
          look: "Choice works when a person can compare and wait. What should happen in an emergency?",
          concern: "Paying more for care they can't choose and can't get in time.",
          strongest: "Some countries with public coverage have long waits for planned surgery.",
        },
      ],
    },
    {
      id: "ai-jobs",
      name: "AI and jobs",
      words: /\b(AI|A\.I\.|artificial intelligence|automat\w*|robots?|chatbots?|algorithms?|artists?|tech (?:bros?|people|companies)|machines?)\b/g,
      question: "Which jobs are changing now, for whom, and how would we know?",
      sides: [
        {
          id: "protect-work", name: "Protect people's work",
          cues: /\b(steal\w*|stole\w*|theft|artists?|replac\w*|jobs?|wipe out|greed\w*|tech bros?|without asking|laid off|livelihoods?)\b/gi,
          value: "Consent and fair pay for skilled work.",
          look: "Past automation ended some occupations and created others, and the people who lost were often not the ones who gained. Which jobs do you see going first?",
          concern: "Losing a living to a machine that learned from their work.",
          strongest: "These systems learned from people's work, usually without asking them.",
        },
        {
          id: "build", name: "Build and adapt",
          cues: /\b(adapt\w*|progress|luddites?|innovat\w*|efficien\w*|small business|productiv\w*|whin\w*|left behind|tools?|gatekeep\w*)\b/gi,
          value: "Opportunity: tools that let ordinary people do more.",
          look: "\"Adapt\" costs different people different amounts. What would the first step look like for someone mid-career?",
          concern: "Slowing down tools that keep small businesses alive.",
          strongest: "Cheaper tools have often widened who gets to make things.",
        },
      ],
    },
  ];

  const GENERAL = {
    id: "other",
    name: "Something else",
    question: "What would the best data on this show, and who collected it?",
    mine: {
      value: "The strongest version of your message starts with what you want to protect. Try finishing this line: \"I care about this because I have seen…\"",
      look: "Which part of your message did you see yourself, and which part did you hear from someone else?",
    },
    theirs: {
      concern: "The other person probably has an experience behind their view too. You could ask, \"What have you seen that makes you care about this?\"",
      strongest: "The local rules can't tell which topic this is. The live version would use what the other person has said so far.",
    },
  };

  /* ---- Pattern spotting ---------------------------------------------- */

  const ACRONYMS = /^(ICE|USA|AI|VA|ACA|NRA|FBI|IRS|GOP|EPA|CEO|DEI|UBI|NHS|HOA|MAGA|COVID|CDC|FDA|DHS|CBP|LGBTQ?|NYC|EU|UK|UN|CNN|MSNBC|TV|DMV|ER|SNAP|CIA|PTSD|DUI|NATO|II|III|OK)$/;

  // One name for each kind, what it means, and what the translator does with it.
  const KINDS = {
    label: { name: "Label", what: "A name for a person or group. The reader defends against the name and misses the point.", then: "The claim inside the label gets said in plain words." },
    motive: { name: "Guess about motive", what: "Says what the other person secretly wants or feels.", then: "It becomes your own belief, just as strong." },
    blame: { name: "Blame", what: "Puts the problem on the reader, or on everyone like them.", then: "It becomes what happened and what you object to." },
    sarcasm: { name: "Sarcasm", what: "Says one thing and means another.", then: "The point underneath gets said directly." },
    heat: { name: "Heat", what: "Shouting, swearing, or an order to be quiet.", then: "The feeling stays, in words: \"I'm angry about this.\"" },
    shaky: { name: "Worth checking", what: "Very wide or certain wording, or a number with no source.", then: "It stays in your message, in your words. You get a private question about the evidence." },
  };

  const RULES = [
    ["label", /\b(?:idiots?|morons?|imbeciles?|stupid|dumb|clueless|ignorant|brain-?dead|brainwashed|propagandi[sz]ed|sheep|sheeple|snowflakes?|libtards?|libs|commies?|communists?|marxists?|fascists?|nazis?|racists?|bigots?|misogynists?|traitors?|un-american|magats?|trumpers?|cult(?:ists?)?|parasites?|freeloaders?|deplorables?|groomers?|thugs?|clowns?|losers?|trash|scum|vermin|monsters?|hypocrites?|cowards?|liars?|luddites?|bootlickers?|tyrants?|elitists?|extremists?|lunatics?|tech bros?|crybab(?:y|ies)|heartless|evil)\b/gi],
    ["motive", /\b(?:you people|you\s+\w+s|you|they|your side)\s+(?:just|only|really|secretly|all)\s+(?:want|care|hate|love|like)s?\b/gi],
    ["motive", /\b(?:you|they)\s+(?:don't|do not|never|couldn't)\s+(?:actually\s+|really\s+|even\s+)?(?:care|cared)(?:\s+(?:less|about|if))?\b/gi],
    ["motive", /\b(?:you|they|you people|your side)\s+(?:want|hate|love)s?\s+(?=\w)/gi],
    ["motive", /\b(?:because\s+)?you(?:'re|\s+are)\s+(?:just\s+|too\s+)?(?:scared|afraid|jealous|greedy|selfish|lazy|bitter|desperate)\b/gi],
    ["motive", /\b(?:the real reason|hidden agenda|(?:paid|told|instructed) to (?:say|think|believe)|won't admit|easier than admitting)\b/gi],
    ["blame", /\b(?:you people|people like you|your kind|you lot|you all|because of you|thanks to you|your fault|on your hands|you(?:'ve| have)? (?:ruined|destroyed|wrecked|broke|caused|stole|robbed)|you (?:always|never))\b/gi],
    ["sarcasm", /\b(?:oh,? (?:sure|please|great|wow|really|right|look)|yeah,? right|yeah,? sure|must be nice|how convenient|congratulations|congrats|good luck with that|spare me|give me a break|thanks a lot|but sure|tell me more about|so-called|boo hoo|cry me a river|gold star|genius|bless your heart|how do you sleep at night)\b/gi],
    ["heat", /\b(?:fuck\w*|(?:bull)?shit\w*|damn(?:ed)?|goddamn(?:ed)?|hell|crap|asshole\w*|bastards?|shut up|wake up|how dare you|don't you dare|sick of|disgusting|pathetic|screw you)\b/gi],
    ["heat", /[!?]*![!?]+|!/g],
    ["shaky", /\b(?:everyone knows|everybody knows|nobody|no one|everyone|everybody|always|never|every single|every one of|all of (?:them|you)|none of (?:them|you)|proven|proves?|obviously|clearly|undeniabl[ey]|it's a fact|the facts are clear|studies show|do your research|half of|most (?:people|of them)|the only reason|every time)\b/gi],
    ["shaky", /(?:\$\s?)?\b\d[\d,.]*\s?(?:%|percent\b|million\b|billion\b|trillion\b)/gi],
  ];

  // Straighten curly quotes one for one, so positions still match the original text.
  const straight = (t) => t.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');

  function findFlags(text) {
    const t = straight(text);
    const found = [];
    const add = (kind, start, end) => {
      if (found.some((f) => start < f.end && f.start < end)) return; // first rule wins
      found.push({ kind, start, end, text: text.slice(start, end) });
    };
    for (const [kind, re] of RULES) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(t))) {
        if (!m[0]) { re.lastIndex++; continue; }
        const len = m[0].replace(/\s+$/, "").length;
        // "If you want peace" and "What do you want?" are not guesses about motive.
        if (kind === "motive" && /\b(?:if|do|did|what|whatever|when|whenever|unless|why|how)\s*$/i.test(t.slice(0, m.index))) continue;
        add(kind, m.index, m.index + len);
      }
    }
    for (const m of t.matchAll(/\b[A-Z]{3,}\b/g)) {
      if (!ACRONYMS.test(m[0])) add("heat", m.index, m.index + m[0].length);
    }
    return found.sort((a, b) => a.start - b.start);
  }

  /* ---- Topic and side guess ------------------------------------------ */

  const hits = (text, re) => (text.match(re) || []).length;

  function guessTopic(text) {
    let best = null;
    for (const topic of TOPICS) {
      const n = hits(text, topic.words);
      if (n && (!best || n > best.n)) best = { topic, n };
    }
    return best ? best.topic : null;
  }

  function guessSide(text, topic) {
    if (!topic) return null;
    const [a, b] = topic.sides.map((s) => hits(text, s.cues));
    if (a === b) return null; // a tie is an honest "can't tell"
    return a > b ? topic.sides[0] : topic.sides[1];
  }

  /* ---- The sketch ----------------------------------------------------- */

  // Label → the plain claim inside it. Rows come in left/right pairs on purpose.
  const LABEL_CLAIMS = [
    [/^(?:fascists?|nazis?)$/i, "I see this position as authoritarian."],
    [/^(?:commies?|communists?|marxists?)$/i, "I see this position as giving the state far too much control."],
    [/^(?:racists?|bigots?|misogynists?)$/i, "I believe this position treats people unfairly because of who they are."],
    [/^(?:snowflakes?|crybab(?:y|ies))$/i, "I believe this reaction is out of proportion."],
    [/^(?:sheep|sheeple|brainwashed|propagandi[sz]ed|cult(?:ists?)?)$/i, "I think your sources are giving you a false picture."],
    [/^(?:traitors?|un-american)$/i, "I believe this does lasting harm to the country."],
    [/^(?:greedy|parasites?)$/i, "I believe this takes from people without giving back."],
    [/^(?:freeloaders?)$/i, "I believe this asks other people to pay your share."],
    [/^(?:monsters?|heartless|evil)$/i, "I believe this position does serious harm to people."],
    [/^(?:hypocrites?)$/i, "I don't see your side following its own rule."],
    [/^(?:cowards?)$/i, "I think your side is avoiding the hard question."],
    [/^(?:liars?)$/i, "I believe what I'm hearing is false."],
    [/^(?:luddites?)$/i, "I believe this position would hold back progress."],
    [/^(?:groomers?|tyrants?|extremists?|lunatics?|elitists?|bootlickers?|thugs?|tech bros?)$/i, null],
  ];
  const DISAGREE = "I strongly disagree with you on this.";

  function claimFor(label) {
    for (const [re, claim] of LABEL_CLAIMS) if (re.test(label)) return claim || DISAGREE;
    return DISAGREE;
  }

  const LABEL = RULES[0][1].source;
  const LABELLED = new RegExp(
    "^(?:and |but |so )?(?:you(?:'re| are)|you people are|your side is|they(?:'re| are)|people like you are)\\s+" +
      "(?:all\\s+|just\\s+|such\\s+|nothing but\\s+|being\\s+|too\\s+)*(?:an?\\s+|a bunch of\\s+)?(?:\\w+\\s+)?" +
      `(${LABEL})[.!?]*$`,
    "i"
  );
  const YOU_LABEL = new RegExp(`\\byou\\s+${LABEL}`, "gi");
  const LABEL_LIKE_YOU = new RegExp(`${LABEL}\\s+like\\s+you\\b`, "gi");
  const TRAILING_JAB =
    /(?:,\s*(?:you\s+)?|\s+you\s+)(?:(?:absolute|total|complete|utter|stupid|dumb|ignorant)\s+)*(?:genius|idiots?|morons?|clowns?|losers?|snowflakes?|cowards?|hypocrites?|tech bros?)(?=[,.!?]|$)/gi;
  const cap = (s) => s.replace(/^\s*["']?[a-z]/, (c) => c.toUpperCase());
  const tidy = (s) =>
    cap(s.replace(/\s+/g, " ").replace(/\s+([,.;:?!])/g, "$1").replace(/^[\s,;:]+|[\s,;:]+$/g, "").replace(/,([.?!])/g, "$1"));

  // "You people just want X" becomes "I believe your side wants X". Same strength, now owned.
  const MOTIVE =
    /(^|[\s,;])(you people|you lot|people like you|you all|your side|they|you\s+(?!always|yes)\w+s|you)\s+(?:just\s+|only\s+|really\s+|secretly\s+|all\s+)?(wants?|hates?|loves?|stole|robbed|ruined|destroyed|wrecked)\b/gi;
  function ownMotives(s) {
    if (/\?\s*$/.test(s)) return s;
    let owned = false;
    const out = s.replace(MOTIVE, (match, lead, who, verb, at) => {
      if (/\b(?:if|do|did|what|whatever|when|whenever|unless|that|why|how|side)\s*$/i.test(s.slice(0, at + lead.length))) return match;
      const they = /^they$/i.test(who);
      const past = /^(?:stole|robbed|ruined|destroyed|wrecked)$/i.test(verb);
      const v = past ? verb : verb.replace(/s$/i, "") + (they ? "" : "s");
      if (owned) return lead + v;
      owned = true;
      return `${lead}I believe ${they ? "they" : "your side"} ${v}`;
    });
    return owned ? out.replace(/\bso you can\b/gi, "so it can") : out;
  }

  // Returns { text, action: kept | restated | removed | needs-model }
  function sketchSentence(sentence) {
    let s = straight(sentence).trim();
    const before = s;

    // A whole sentence built around a label: "You're a bunch of sheep."
    const labelled = s.match(LABELLED);
    if (labelled) return { text: claimFor(labelled[1]), action: "restated" };

    // Pure jabs carry no claim of their own.
    if (/^(?:wake up|shut up|yeah,? right|yeah,? sure|oh,? please|oh,? wow|how convenient|give me a break|spare me|congratulations|congrats|boo hoo|cry me a river|good luck with that|thanks a lot|screw you|do your research|how do you sleep at night)(?:,?\s+\w+){0,2}[.!?]*$/i.test(s)) {
      return { text: "", action: "removed" };
    }

    const swaps = [
      [/^(?:oh,? (?:sure|please|great|wow|right|really)|yeah,? right|yeah,? sure|but sure|spare me|congratulations|congrats|wake up|do your research)[,.!]*\s+(?:and\s+|but\s+)?/i, ""],
      [/\bevery(?:body|one) knows (?:that )?/gi, ""],
      [/\bmust be nice to\b/gi, "I don't get to"],
      [/\bhow dare you\b/gi, "I'm angry that you"],
      [/\b(?:i'?m|i am) (?:so )?sick of\b/gi, "I'm tired of"],
      [LABEL_LIKE_YOU, "people with your view"],
      [/\b(?:you people|you lot|people like you|you)\s+(?:don't|do not|never)\s+(?:actually\s+|really\s+|even\s+)?care\s+(?:about|if)\b/gi, "I don't see your side caring about"],
      [/,\s*you(?:\s+(?:just|only|really))?\s+care\s+about\b/gi, ", and I believe your side cares about"],
      [/\byou(?:'re|\s+are)\s+(?:just\s+|too\s+)?(scared|afraid|jealous|greedy|selfish|lazy|bitter|desperate)\b/gi, "I believe your side is $1"],
      [/\byou\s+(always|never)\b/gi, "I $1 see your side"],
    ];
    for (const [re, to] of swaps) s = s.replace(re, to);
    s = ownMotives(s);
    const later = [
      [/\b(?:you people|you lot|people like you|your kind|you all)\b/gi, "your side"],
      [/\bthanks to you\b|\bbecause of you\b/gi, "because of what your side supports"],
      [/\b(?:fuck\w*|goddamn(?:ed)?|damn(?:ed)?)\s+/gi, ""],
      [/\b(?:bull)?shit\b/gi, "false"],
      [YOU_LABEL, "you"],
      [TRAILING_JAB, ""],
    ];
    for (const [re, to] of later) s = s.replace(re, to);

    // Lower the volume: capitals and stacked punctuation.
    s = s.replace(/\b[A-Z]{3,}\b/g, (w) => (ACRONYMS.test(w) ? w : w.toLowerCase()));
    s = s.replace(/[!?]*\?[!?]*/g, "?").replace(/!+/g, ".").replace(/\bi\b/g, "I");
    s = s.replace(/\byour side are\b/gi, "your side is").replace(/\byour side have\b/gi, "your side has")
         .replace(/\byour side don't\b/gi, "your side doesn't").replace(/\byour side were\b/gi, "your side was");
    s = tidy(s);

    // If heat remains that rules can't restate, say so instead of pretending.
    const owned = s.replace(/I (?:believe|always see|never see) (?:your side|they) \w+(?: \w+)?/g, "I believe");
    const left = findFlags(owned).filter((f) => f.kind !== "shaky");
    if (left.length) return { text: s, action: "needs-model", left: left.map((f) => f.text) };
    if (!/[a-z]{2}/i.test(s)) return { text: "", action: "removed" };
    const bare = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return { text: s, action: bare(s) === bare(before) ? "kept" : "restated" };
  }

  function splitSentences(text) {
    return (String(text).match(/[^.!?\n]+(?:[.!?]+["'\u2019\u201D)]*|(?=\n)|$)/g) || [])
      .map((s) => s.trim())
      .filter((s) => /\w/.test(s));
  }

  function evidenceQuestions(flags, topic) {
    const out = [];
    for (const f of flags.filter((x) => x.kind === "shaky")) {
      const t = straight(f.text).toLowerCase();
      if (/\d|half/.test(t)) out.push(`Where does "${f.text.trim()}" come from, and what exactly does it count?`);
      else if (/knows|obvious|clear|fact|undeniab/.test(t)) out.push(`You wrote "${f.text}". What would you show someone who doesn't know that yet?`);
      else if (/stud|research/.test(t)) out.push(`You wrote "${f.text}". Which one, and does a careful critic accept it?`);
      else if (/prove/.test(t)) out.push(`You wrote "${f.text}". What else could explain the same facts?`);
      else out.push(`You wrote "${f.text}". Is that every case, or the ones you have seen?`);
      if (out.length === 2) break;
    }
    if (!out.length) out.push((topic || GENERAL).question);
    return [...new Set(out)];
  }

  // options: { topicId, sideId } override the guesses.
  function analyze(text, options) {
    const opts = options || {};
    const guessedTopic = guessTopic(text);
    const topic = opts.topicId ? TOPICS.find((t) => t.id === opts.topicId) || null : guessedTopic;
    const guessedSide = guessSide(text, topic);
    const side = topic && opts.sideId ? topic.sides.find((s) => s.id === opts.sideId) || null : guessedSide;
    const other = side ? topic.sides.find((s) => s !== side) : null;
    const hold = S.localSafetyCheck(text);
    const flags = findFlags(text);
    const base = { topic, side, other, flags, hold };
    if (!text.trim()) return { ...base, empty: true };
    if (hold) return { ...base, holdText: S.holdText(hold, "A") };

    return {
      ...base,
      sentences: splitSentences(text).map((raw) => ({ raw, ...sketchSentence(raw) })),
      questions: evidenceQuestions(flags, topic),
      cards: side
        ? { you: { value: side.value, look: side.look }, them: { concern: other.concern, strongest: other.strongest } }
        : { you: GENERAL.mine, them: GENERAL.theirs },
    };
  }

  /* ---- Example messages, heat from both directions -------------------- */

  const EXAMPLES = [
    { name: "Border security", text: "You people want open borders so you can win elections. My cousin's town is overwhelmed and nobody in Washington cares. Everyone knows the asylum system is a joke. Wake up!" },
    { name: "Deportations", text: "You people just want to hurt families. ICE took my neighbor's dad while his kids were at school. You don't care about law and order, you care about cruelty. How do you sleep at night?" },
    { name: "Rent", text: "Must be nice to own the place! My rent has gone up every single year and my landlord is a parasite. You just want poor people to disappear. The market has failed us." },
    { name: "Taxes", text: "You socialists just want free stuff. I built my business from nothing and half of it goes to taxes for people who never work. You're all freeloaders. Get your hands out of my pocket!" },
    { name: "Online speech", text: "You're a fascist. You want to censor everyone who disagrees with you and call it safety. I got banned for asking a question. You always say misinformation when you mean you lost the argument." },
    { name: "Online hate", text: "You're a bunch of bigots. My sister gets harassed online every single day and you call it free speech. You don't care about speech, you care about bullying people." },
    { name: "AI is theft", text: "Congratulations, tech bros. You stole every artist's work and now you want applause. AI is going to wipe out every creative job and nobody asked us!" },
    { name: "AI is progress", text: "Luddites like you cried about every invention. AI saved my small business. You're just scared of change. Adapt or get left behind!" },
  ];

  globalThis.MPSandbox = { TOPICS, GENERAL, KINDS, EXAMPLES, analyze, findFlags };
})();
