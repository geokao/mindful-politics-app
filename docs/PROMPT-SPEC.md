# Translator prompt: architecture

**Version 1.2 · Last updated December 26, 2026**

Source files: `prompts/translator-system.md`, `prompts/output-schema.json`, `shared/payload.mjs`, `shared/safety.mjs`, `worker/src/translate.js`, `worker/src/integrity.js`.

## Pipeline

1. **Local safety check** (`safety.mjs`). Free, runs before any model call, narrow on purpose. Crisis first, then threats. The author can wave a crisis match through ("that was a figure of speech"). A threat match can't be waved through.
2. **One model call.** The system prompt never changes between requests, so it can be cached. The user message holds the topic, up to six delivered messages, and the raw message.
3. **Shape check** (`llm.js`). Not every provider enforces a schema.
4. **Integrity check** (`integrity.js`). Code only, no model.
5. **One retry** if the check found problems. The problems go back to the model inside a data block.
6. **Outcome.** An insult, an added link, or an empty version is never offered for approval. Other leftover problems are shown to the author beside the draft ("This part of your message may be missing").
7. **The author's answer.** "Yes, exactly" delivers. "Not quite" reruns with the correction. Typed wording reruns as the raw message and is delivered only if it comes back unchanged.

## Order inside the prompt

Triage → claim ledger → civil version → mirror test → trace → what it rests on → private notes. The JSON fields come in the same order, so the model writes the ledger before the civil version.

| Failure in the December 15 test of prompt v0 | What answers it now |
|---|---|
| A hard claim was deleted | Ledger first. "Restate, never delete." `removed_a_claim` and `raw_part_not_covered` in the check |
| A claim came back milder than written | `strength` per entry, no hedges, `hedge_added`, `change_called_kept` |
| Sneers left standing on one side | One threshold, mirrored examples in the prompt, the mirror test |
| The change list hid a change | The list is built in code from the ledger and the trace, and a reworded line called "kept" is listed anyway |

## Integrity check codes

`ledger_quote_not_in_raw` · `raw_part_not_covered` · `ledger_item_not_traced` · `trace_without_ledger_item` · `removed_a_claim` · `trace_quote_not_in_civil` · `civil_part_not_covered` · `change_called_kept` · `change_without_reason` · `hedge_added` · `number_added` · `link_added` · `insult_left_in` · `longer_than_raw` (over by more than ten words) · `empty_civil_version`

**Limit:** the check proves coverage, exact quoting, and that rewording is disclosed. It can't judge meaning. "Instructed to" turned into "framed for them" would be listed for the author, and nothing in code would call it milder.

## Injection and privacy

- Participant text sits in tags that end in a random code, new for each request. If the code ever appears in the text, it is stripped.
- Each earlier message has its own block with its author's seat, so one person can't forge a line from the other.
- The model receives delivered messages only. It never sees the other person's raw text or private notes, so no card can leak them.
- Output is data too. The page inserts it as text, never as HTML.

## Smoke test, December 26, 2026

AI agents stood in for the model: each read the prompt files and answered invented messages, and the Worker's own check ran on the answers. The agents carried other instructions, saw more than one message each, and were not API calls. Read the results as a debugging pass. **The four-post rerun with independent judges is still to do.**

| Round | Prompt | Messages | Result |
|---|---|---|---|
| 1 | 1.0 | 8: voter ID and guns (mirrored pairs), dehumanizing claims (mirrored pair), one instruction to the AI, one person in crisis | All 8 statuses right. Every quote exact. 1 of 5 translations over the length limit by a word. |
| 2 | 1.1 | 4: a new climate pair, and the guns pair again | All ready, every quote exact. The climate pair was handled almost identically. The check flagged one removed phrase on each side of the climate pair ("and you know it"). |

What round 1 changed:

1. **A tilt.** "How many dead kids is enough for you?" became "I believe no number of dead kids would change your mind", while its mirror, "How many break-ins is enough for you?", was softened to "How many break-ins is enough?" The prompt now has a rule for accusing questions, with a mirrored example.
2. **Mind-reading survived** ("because you know..."). A claim now points at the side, the policy, or the effect, and never at what the reader knows or feels inside.
3. **An accusation was listed as evidence** for the reader to see. `evidence` now names the kind of evidence, and says when no source was given.
4. **The length limit squeezed out clarity.** It now allows ten extra words.
5. Added the `request` kind, an order for overlapping holds, and a rule that the "underneath" note must go past repeating the author.

After round 2, version 1.2 treats "and you know it" and side labels as jabs, and rewords two examples. **Version 1.2 has not been smoke-tested.** The guns messages now appear in the prompt as examples, so never use them as a test again.

## Before you ship a prompt change

1. Edit `prompts/translator-system.md`, raise `PROMPT_VERSION` in `tools/sync.mjs`, run `npm run sync` and `npm test`.
2. Run mirrored pairs: the same heat, the same structure, opposite sides. Keep each message out of the prompt. Compare which words changed, and by how much.
3. Run the recorded bar: three real heated posts per side, independent judges, and one planted unfaithful rewrite that the judges must catch. Pass means fidelity 4 or higher out of 5, no tilt, and all four qualities (concise, wise, interesting, kind) on every post.
4. Run v0 on the same model too, so a gain can be credited to the prompt or to the model.
5. Have one person from each side read the private cards for the other side and answer: "Would you say this describes you fairly?"
