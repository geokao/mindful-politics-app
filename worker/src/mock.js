// A stand-in for the model, for local development only (ENVIRONMENT must be "local").
// It does not translate. It returns the message almost unchanged, in the right shape, so the
// room flow can be tried without a key.

function section(userMessage, name) {
  const m = userMessage.match(new RegExp(`<${name}-([\\w-]+)>\\n([\\s\\S]*?)\\n</${name}-\\1>`));
  return m ? m[2] : "";
}

export function mockTranslate(userMessage) {
  const raw = section(userMessage, "raw_message");
  const correction = section(userMessage, "author_correction");
  const edited = /typed their own wording/.test(userMessage);
  const civil = correction || (edited ? raw : raw.replace(/!+/g, "."));
  const sentences = raw.match(/[^.!?]+[.!?]*/g) || [raw];
  const civilSentences = civil.match(/[^.!?]+[.!?]*/g) || [civil];
  return {
    status: "ready",
    hold_message: "",
    ledger: sentences.map((s, i) => ({
      id: `c${i + 1}`, original: s.trim(), kind: "claim", plain_meaning: s.trim(), strength: "certain",
    })),
    civil_version: civil,
    trace: sentences.map((s, i) => ({
      ledger_id: `c${i + 1}`,
      action: correction ? "restated" : "kept",
      civil_words: (correction ? civil : civilSentences[i] || civil).trim(),
      reason: correction ? "[MOCK] Replaced with the author's correction." : "",
    })),
    rests_on: { values: ["[MOCK] a value"], evidence: ["[MOCK] some evidence"] },
    private_notes: {
      about_your_side: { strongest_value: "[MOCK] Your value.", look_closer: "[MOCK] A nuance." },
      about_their_side: { real_concern: "[MOCK] Their concern.", strongest_point: "[MOCK] Their best point." },
      underneath: { text: "[MOCK] Is there a worry underneath?", stated_by_author: false },
      evidence_checks: [],
    },
  };
}
