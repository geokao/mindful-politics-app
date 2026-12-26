// One translation: safety check, model call, integrity check, one retry.
import { buildUserMessage, cleanForPrompt, localSafetyCheck, holdText } from "./generated/shared.js";
import { callModel } from "./llm.js";
import { checkIntegrity, whatChanged, problemsForAuthor, blocksDelivery, normalize } from "./integrity.js";
import { randomToken } from "./tokens.js";
import { ApiError } from "./http.js";

// input: { author, topic, conversation, rawMessage, mode, previousVersion, correction, crisisAcknowledged }
// conversation must hold DELIVERED messages only. The other person's raw text and private notes
// are never passed in, so they can never leak through a card.
export async function translate(env, input, fetcher) {
  // Free, local, and first. A crisis match can be waved through once by the author
  // ("that was a figure of speech"). A threat match can't.
  // On a correction, the raw message has already been through here.
  const typed = input.mode === "correction" ? input.correction : input.rawMessage;
  const hold = localSafetyCheck(typed);
  if (hold && !(hold === "hold_crisis" && input.crisisAcknowledged)) {
    return { status: hold, message: holdText(hold, input.author), source: "local" };
  }

  const ask = async (failed) => {
    const code = randomToken(9).replace(/[^A-Za-z0-9]/g, "x"); // new for every request
    let userMessage = buildUserMessage({ ...input, code });
    if (failed) {
      // The details quote participant text, so they go back inside a data block too.
      const list = failed.map((p) => `- ${p.code}: ${cleanForPrompt(p.detail, code)}`).join("\n");
      userMessage += "\n\nYour first answer failed an automatic check. Fix these points and answer again in full." +
        `\n<check_results-${code}>\n${list}\n</check_results-${code}>`;
    }
    return callModel(env, userMessage, fetcher);
  };

  let result = await ask();
  if (result.status !== "ready") return held(result, input.author);

  // On a correction the author's new words count as their own, but only the raw message has to be
  // covered. If the correction dropped a claim, the author is shown that before they say yes.
  const check = (r) => checkIntegrity(input.rawMessage, r, input.mode === "correction" ? input.correction : "").problems;

  let problems = check(result);
  if (problems.length) {
    const second = await ask(problems);
    if (second.status !== "ready") return held(second, input.author);
    const secondProblems = check(second);
    if (secondProblems.length <= problems.length) {
      result = second;
      problems = secondProblems;
    }
  }
  if (blocksDelivery(problems)) {
    throw new ApiError(502, "translation_not_good_enough",
      "The translator couldn't produce a version that is safe to send. Nothing was sent. Please try again, or say it another way.");
  }
  // The last look: a civil version must never contain a threat, whoever wrote it.
  if (localSafetyCheck(result.civil_version) === "hold_threat") {
    return { status: "hold_threat", message: holdText("hold_threat", input.author), source: "local" };
  }

  return {
    status: "ready",
    civilVersion: result.civil_version.trim(),
    unchanged: normalize(result.civil_version) === normalize(input.rawMessage),
    restsOn: { values: result.rests_on.values.slice(0, 3), evidence: result.rests_on.evidence.slice(0, 4) },
    whatChanged: whatChanged(result),
    pleaseCheck: problemsForAuthor(problems),
    privateNotes: {
      aboutYourSide: {
        strongestValue: result.private_notes.about_your_side.strongest_value || "",
        lookCloser: result.private_notes.about_your_side.look_closer || "",
      },
      aboutTheirSide: {
        realConcern: result.private_notes.about_their_side.real_concern || "",
        strongestPoint: result.private_notes.about_their_side.strongest_point || "",
      },
      underneath: {
        text: result.private_notes.underneath.text || "",
        statedByAuthor: Boolean(result.private_notes.underneath.stated_by_author),
      },
      evidenceChecks: result.private_notes.evidence_checks.slice(0, 2).map((c) => ({ claim: c.claim || "", question: c.question || "" })),
    },
  };
}

function held(result, author) {
  const fallback = {
    hold_dehumanizing: "This one can't be sent. It says a group of people is worth less than others. What have you seen, or what do you fear, that led here?",
    needs_more: "There isn't a view or a feeling here to carry yet. What do you want them to understand?",
  };
  return {
    status: result.status,
    message: result.hold_message || holdText(result.status, author) || fallback[result.status],
    source: "model",
  };
}
