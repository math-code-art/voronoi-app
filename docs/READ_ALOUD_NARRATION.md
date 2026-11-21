# Read Aloud narration refinement

Date: 2026-11-20. Branch: `feat/tutorial-progress-shared-background`.

This refinement preserves the existing uncommitted accessibility work. It changes audio planning and scheduling only; there are no layout, control-markup, Lens algorithm, trace, restoration, visible educational-copy, formula or step-navigation changes. No commit, push, merge, deployment, or modification of main was performed.

## 1. Why the previous delivery sounded mechanical

The previous builder joined the title, explanation, insight, value, caption and focus note into one text string. It discarded the distinction between title, paragraphs, legend-like captions and navigation suggestions. It provided neither a counted introduction nor a conclusion based on the next real step. The player split that string into sentences and called `speak()` immediately from each preceding `end` event. Sentence-sized utterances limited engine stalls, but did not provide deliberate section pacing. Increasing punctuation alone would not reliably solve that structure.

## 2. Structured content from the existing source of truth

`narration.js` creates a pure plan with `introduction`, `explanationSegments`, optional `takeaway`, `closing` and ordered `segments`. Each segment carries normal text and a `pauseAfterMs` value.

`tutorial-client.js` supplies the real current index and complete current step list, including short labels from the existing `stepPresentation` mapping. It still supplies the exact resolved visible explanation and insight, including current inspection alternatives, numeric presentation values, current focus context and verified `stepMath` content. No separate generic mathematical script or extra trace computation is introduced.

The short plan uses the current explanation, relevant numeric values, optional view context and a useful takeaway. It skips redundant first/final takeaways, raw captions, uppercase section labels, button text and navigation-only presentation values. Exact repeated sentences are removed across sections. An explicitly revealed point overlay contributes its current explanation, not a raw SVG/text dump. These changes do not remove visible content.

The detailed plan has the same counted opening, followed by an invitation to explore the mathematics, the actual math introduction, explanatory paragraphs, reviewed formula interpretations and result-specific relevance. It does not prepend the whole short narration. Existing formula interpretations and original visible expressions are preserved. Prose notation is normalized for speech; ampersands become “and,” middot separators become sentence boundaries and prose equalities become “is.”

## 3. Pauses and scheduler

The existing Web Speech player now accepts the structured plan. It retains short sentence-sized utterances and explicit section boundaries:

| Boundary | Added gap after the native utterance ends |
| --- | ---: |
| Counted introduction | 450ms |
| Explanation paragraphs / major sections | 320ms |
| Before closing | 500ms |
| Sentences inside a paragraph | 140ms |
| Long-sentence safety splits | 60ms |

Gaps begin on the actual `end` event, rather than estimating speech duration. They supplement the selected voice’s own punctuation pauses. One timer schedules the next utterance; there are no polling or audio-rendering loops, SSML assumptions, repeated commas, or artificial ellipses. These are initial pacing choices, verified for timing behavior but still requiring human listening for subjective tuning.

## 4. Voice and rate

Each playback prefers the device’s default English voice, then a local English voice, then another available English voice. Otherwise it leaves the voice unset and uses the browser default with English language. There are no hardcoded voice names or claims that a particular installed voice sounds natural. Selection is pinned for that playback to avoid a late voice-list event changing voices mid-explanation. `voiceschanged` still refreshes availability for a later user-initiated playback.

The default remains **1×**, within the requested 0.9–1.0 range, preserving the existing accessible speed choices and saved preference: 0.85×, 1× and 1.15×. Explicit section pauses address the rushed boundaries without an unverified global slowdown. Pitch remains the native default. Platform voice quality and timing can differ.

## 5. Complete Step 3 example

Captured from the ordinary whole-image Mosaic workflow in Chromium: **step three of seven**, current short name **Chances**, 500 initial points. The recorded random realization in this QA run gave the numeric values below; another result can differ. Paragraphs below indicate conceptual sections, not SSML.

> You're on step three of seven: Chances.
>
> Darker parts and edges in your image guide point placement. Gold means more chance at one location; blue still has a chance. Gray marks places assigned no chance by the map.
>
> The key idea is this. A lower chance at each place can add up over a large area. Here blue holds 52% of the total chance and received 249 of the 500 points.
>
> Now select Next to examine the points in your result, and how they relate to these chances.

The percentage/count sentences come from the current verified insight, not from this report or a fixed recording. Spoken fractions/percentages retain their actual numeric values; their pronunciation is handled by the selected English voice.

## 6. Complete final-step example

Captured from the same seven-step Mosaic workflow:

> You're on step seven of seven: Result.
>
> Here is your complete Lens picture, including any point dots or selection rings that were visible.
>
> You've reached the end of this tutorial. You can revisit any step, or return to Lens to explore another image or style.

There is no Next instruction and no automatic navigation. The ending does not claim that an empty selection painted a mosaic or that a particular style performed unrecorded operations.

## 7. Dynamic numbers and ordering

The opening uses `index + 1`, `steps.length` and the current actual short name. Small counts are written as natural English words, including “three of seven” and “four of nine”; ampersands become “and.” Counts are not hardcoded to seven or nine. The real step list continues to decide whether Selection, Settling, Triangles and Selected effect exist.

## 8. Relevant closings

The builder resolves `steps[index + 1]` first, then chooses a short topic bridge by that step’s ID. This bridge adds navigation guidance, not new mathematical claims. For example:

- Whole-image first → Light and edges.
- Selected-area first → Selection.
- Chances → points **in the result**, avoiding the false implication that Relax’s final positions are the original random choices.
- Points → Settling only when the next recorded step is Settling; otherwise Regions.
- Color → Triangles for the tested Low-poly result; Color → Selected effect for the tested selected-area Mosaic result.
- Missing next step → final conclusion, with no Next instruction.

An unfamiliar future next step falls back to its supplied label/title. The narration never invents a missing next step or automatically advances playback into it.

## 9. Pause, Resume, Stop and stale audio

During a scheduled gap, Pause clears the timer and saves the remaining milliseconds using a monotonic clock. Resume schedules only that remainder, without repeating the introduction or skipping to the next section. During speech, native pause/resume is used when acknowledged; the existing fallback cancels and repeats the active sentence when native pause is unavailable. A native `end` received while paused counts as a completed sentence and holds the following gap.

Stop clears the entire remaining queue, utterance handlers, startup timeout and pending gap. Replay builds a fresh plan from the current step. Repeated Play replaces the old queue. The existing epoch guard now covers both utterance callbacks and timer callbacks. Speech ends/cancels on existing step, result, inspection, math-mode, visibility and navigation lifecycle hooks. No next step starts automatically, and active speech is never restored after reload. Speed changes retain the existing stop-and-restart-by-user behavior.

## 10. Exact incremental files changed

Modified relative to the uncommitted accessibility implementation present at task start:

- `src/lib/trace/math-speech.js`: moved the old flat narration builder out; reviewed formula interpretations and notation lexicon retained.
- `src/lib/trace/narration.js` **(new)**: structured content, counted openings, pacing metadata, next-step bridges and final conclusion.
- `src/lib/trace/speech-player.js`: cancellable timed segment scheduler, gap pause/resume, per-utterance startup watchdog and stable voice selection.
- `src/lib/trace/read-aloud.js`: pass a structured plan and explicit current overlay description to the existing player.
- `src/lib/trace/tutorial-client.js`: add real step metadata/index to the existing narration model.
- `src/lib/trace/accessibility.test.js`: update the existing narration assertions to use the structured plan; retain all previous lifecycle/data checks.
- `src/lib/trace/narration.test.js` **(new)**: real ordering/content and scheduler tests.
- `docs/READ_ALOUD_NARRATION.md` **(new)**: this report.

The preceding accessibility report describes the prior milestone. This document supersedes only its description of the flat narration and immediate sentence scheduling. Other pre-existing uncommitted changes are preserved.

## 11. Automated results and preservation

- `npm test`: **385 tests / 25 files passed**, including the existing 334 tests and 51 focused narration tests.
- `npm run build`: passed.
- `git diff --check`: passed.
- **40 browser assertions** passed with actual timers and a controlled speech engine: counted introductions, section gaps, pause during silence, preserved remaining delay, stop/replay, rapid Next/Previous, feature-change cancellation, speed, no autoplay, mobile Listen target, selected-area/style ordering and unchanged trace hashes. This is playback-state/timing evidence, not an audible-naturalness assessment.
- The execution-path tests exercise 38 real-engine fixture configurations covering styles, masks, Grow/Lloyd, applied weights, empty/temporary selections and aspect ratios. They verify narration does not consume randomness or mutate the trace.
- A task-start SHA-256 comparison found only five pre-existing files modified; **236 other pre-existing files are byte-identical**, including all earlier UI/CSS/accessibility changes, displayed explanations, original formulas, step lists, trace persistence, Lens algorithms, workers and visualization code. New source/report files are listed above.
- Browser fingerprints remained unchanged through audio controls for the ordinary Mosaic result, selected-area Mosaic and Low-poly fixtures. Existing source/output/geometry correctness tests passed. Generated computation worker hashes remain unchanged.

Generated local evidence is under ignored `output/playwright/narration/`: `start-scope.json`, `scope.json`, `browser.json`, script snapshots and native/Safari probes. The reusable focused tests live in `src/lib/trace/narration.test.js`.

## 12. Native speech and listening status

An isolated Chromium context inspected the real platform voice list and activated the actual Listen button. The device supplied English voices and selected its default **Samantha** for that run; the code does not name Samantha. Real native speech emitted start/end events at rate 1. There were 190 available platform voices in this run. The following native cases ran separately from controlled-engine browser assertions:

| Native Chromium case | Result |
| --- | --- |
| Whole-image Mosaic first | All 5 utterances completed; no speech errors |
| Whole-image Mosaic Step 3 | All 8 utterances completed; no speech errors |
| Whole-image Mosaic final | All 4 utterances completed; no speech errors |
| Selected-area Mosaic first | All 5 utterances completed; no speech errors |
| Low-poly Color → Triangles | All 6 utterances completed; no speech errors |
| Detailed math | First 3 utterances completed, then explicitly stopped; the complete detailed lecture was not audibly reviewed |

The ordinary whole-image case used the actual Lens workflow. Selected-area and Low-poly native cases used deterministic real-engine fixtures; they test narration and ordering, not a new segmentation-model evaluation. Measured native end-to-next-queue gaps were about **451–452ms** after introductions, **320–322ms** at section boundaries, **502–503ms** before closing, and **141–143ms** between sentences. These measurements exclude the voice’s own start latency. `native-full.json` records each text/rate/voice and event timestamp. The native runs confirm the scheduler reaches complete closing sections; they do not establish subjective naturalness.

**Audible delivery has not been judged by a human or an audio-evaluation system.** Native events establish that speech ran, not that pacing, pronunciation or warmth sounds right. This report does not claim otherwise.

Safari 18.3 is installed, but a fresh WebDriver session was rejected because “Allow remote automation” is disabled in Safari Settings. No Safari setting was changed, and Safari playback was not tested. No physical iOS/Android or assistive-technology listening session was performed.

## 13. Remaining browser limits and short listening checklist

Native voices add their own silence, may use local or remote services, and may require renewed user activation for later utterances. This implementation reports startup/errors and offers Replay; it cannot guarantee identical voice quality, offline operation, pause behavior or millisecond timing across devices. Background-tab timer throttling is avoided by the existing cancel-on-visibility behavior. Very long sentences may require a short mid-sentence safety split. No synchronized word highlighting or continuous reading is claimed.

Before exhibition, listen on Chromium and Safari, including a physical phone:

1. Play first, middle and final steps for whole-image Mosaic, selected-area Mosaic and a style with Triangles/Settling. Confirm spoken counts/names and actual next-step topic.
2. Listen through the introduction, explanation, takeaway and closing. Decide whether the 450/320/500ms section gaps need modest adjustment for the device voice.
3. Listen to detailed math at 1× and 0.85×. Check decimal/variable pronunciation, natural formula phrasing and that the written equations remain available unchanged.
4. Pause in speech and in silence, Resume, Stop and Replay. Then select Next/Previous rapidly, change the result, hide the page and return. Confirm no delayed old audio or autoplay.
5. With a screen-reader user, verify the unchanged keyboard/focus behavior, concise status announcements and optional nature of Read Aloud.

API reference: [MDN SpeechSynthesis](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis) documents native synthesis control and voice discovery; [MDN utterance rate](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/rate) explains that rate 1 is relative to the platform/voice default. Timing choices in this report are implementation decisions, not browser guarantees.
