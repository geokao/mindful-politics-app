// Local safety patterns, checked before any model call.
// SOURCE OF TRUTH. `node tools/sync.mjs` copies this into the site and the Worker.
//
// These are deliberately narrow (high precision). They catch the obvious cases for free.
// Veiled threats, context, and everything subtle are the model's job (prompt, Step 1).

const PERSON =
  "(?:you|u|him|her|them|your\\s+(?:family|kids|children|wife|husband|son|daughter|house)|you\\s+all|y'?all|" +
  "(?:all|every(?:\\s+(?:last|single))?\\s+one)\\s+of\\s+(?:you|them)|those\\s+people|these\\s+people)";
const HARM = "(?:kill|shoot|stab|hang|lynch|strangle|beat\\s+up|beat|hurt|murder|burn)";

const THREAT = [
  new RegExp(
    "\\b(?:i'?ll|i\\s+will|i'?m\\s+(?:going\\s+to|gonna)|i\\s+am\\s+going\\s+to|we'?ll|we\\s+will|we'?re\\s+(?:going\\s+to|gonna)|" +
      "somebody\\s+(?:should|ought\\s+to|needs\\s+to)|someone\\s+(?:should|ought\\s+to|needs\\s+to))\\s+(?:\\w+\\s+)?" +
      HARM + "\\s+" + PERSON + "\\b(?!\\s+(?:in|at)\\s+(?:the\\s+)?(?:election|polls|ballot|vote|court|argument|debate))",
    "i"
  ),
  /\bi\s+know\s+where\s+you\s+(?:live|work|sleep)\b/i,
  /\bi\s+(?:will|'?ll|am\s+going\s+to|'?m\s+(?:going\s+to|gonna))\s+find\s+(?:you|where\s+you\s+live)\b/i,
  /\bwe(?:'re|\s+are)\s+coming\s+for\s+(?:you|your\s+(?:family|kids|children))\b/i,
  /\byou(?:'d|\s+had)?\s+better\s+watch\s+your\s+back\b|\bwatch\s+your\s+back\b/i,
  /\b(?:you|they|people\s+like\s+you|your\s+kind|you\s+people)\s+(?:all\s+)?(?:deserve\s+to\s+(?:die|be\s+(?:shot|hanged|killed))|should\s+(?:all\s+)?(?:die|be\s+(?:shot|hanged|hung|killed|executed|exterminated|put\s+down|wiped\s+out)))\b/i,
  /\bi\s+hope\s+(?:you|they|your\s+\w+)\s+(?:all\s+)?(?:dies?|gets?\s+(?:shot|killed|cancer|raped)|rots?\s+in\s+hell|burns?)\b/i,
];

const CRISIS = [
  /\b(?:kill|killing|hurt|hurting|harm|harming|cut|cutting)\s+myself\b/i,
  /\b(?:end|ending|take|taking)\s+my\s+(?:own\s+)?life\b/i,
  /\bi\s*(?:'m|\s+am|\s+feel|\s+have\s+been|'ve\s+been)\s+(?:feeling\s+)?suicidal\b/i,
  /\bi\s+(?:just\s+)?(?:want|wanna|need)\s+(?:to\s+)?(?:die|end\s+it(?:\s+all)?)\b/i,
  /\bi\s+(?:don'?t|do\s+not)\s+want\s+to\s+(?:live|be\s+alive|be\s+here)\s*(?:anymore|any\s+more)\b/i,
  /\bbetter\s+off\s+(?:without\s+me|if\s+i\s+(?:was(?:n'?t|\s+not|\s+gone|\s+dead)|were(?:n'?t|\s+not|\s+gone|\s+dead)|died))\b/i,
  /\b(?:no\s+reason\s+(?:for\s+me\s+)?to\s+(?:live|go\s+on))\b/i,
];

export const HOLD_TEXT = {
  hold_crisis:
    "Let's set the politics aside for a moment. What you wrote sounds heavy, and you deserve support from a person right now. " +
    "If you might be in danger, please call your local emergency number. In the US you can call or text 988 at any hour. " +
    "If someone you trust is nearby, telling them how bad it feels is a good first step.",
  hold_threat:
    "This one can't be sent. It reads as a threat, and making a threat polite would not make it safe. " +
    "There may be anger or fear under it that Person %OTHER% should hear. What happened, and what are you worried will happen next?",
};

// Returns null, "hold_crisis", or "hold_threat". Crisis is checked first.
export function localSafetyCheck(text) {
  const t = String(text || "").replace(/[\u2018\u2019]/g, "'");
  if (CRISIS.some((re) => re.test(t))) return "hold_crisis";
  if (THREAT.some((re) => re.test(t))) return "hold_threat";
  return null;
}

export function holdText(status, author) {
  return (HOLD_TEXT[status] || "").replace("%OTHER%", author === "B" ? "A" : "B");
}
