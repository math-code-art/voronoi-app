# Accessibility and interaction review

Review date: 2026-11-20. Development branch: `feat/tutorial-progress-shared-background`, based on `0b1e682`. WCAG 2.2 AA is the target; this report is **not a certification or a claim of complete conformance**. No commit, push, merge, deployment, or modification of main was performed.

## A. Baseline audit

The audit covered Lens and Tutorial before editing. Local evidence is in `output/playwright/accessibility/before.json`: visible labels, accessible-name sources, roles, tab order, and measured control rectangles for four views. These are browser/DOM observations, not claims about physical screen-reader output.

Highest priority barriers:

- Seven Tutorial stage buttons overrode their visible short labels with different accessible names. Axe reported label-content-name-mismatch in both themes.
- Lens tabs lacked panel relationships, roving tab stops, and arrow/Home/End focus handling.
- No skip link; main lacked a focus destination. Lens canvases lacked explicit image semantics.
- Range labels included the changing output value. Ranges were 16px high and measurement-detail selects 19px high. Native associated upload/radio labels were already about 44px high despite their visually hidden inputs.
- Equations were plain visual paragraphs without reviewed spoken notation. Tutorial had no Read Aloud or extended view-description disclosure.
- SAM prompts required a pointer. Sample selection was represented by a CSS class without a pressed state.
- OS reduced motion was supported, but there was no visitor-controlled continuous-background pause setting.
- Saved-data dialog initially focused the destructive action. Focus borders and disabled opacity needed improvement. Baseline dark-theme switching produced 12 contrast findings while control colors interpolated; those findings should not be interpreted as 12 persistent steady-state failures.

Control inventory and disposition:

| Controls / visible labels | Name and semantics | Keyboard / focus | Size, motion and mobile review |
| --- | --- | --- | --- |
| VoroLens, Lens, Tutorial, Return to Lens | Native links; current-page state | Tab/Enter; added skip destination | Navigation links about 44px; preserved responsive header, now wraps |
| Theme | Existing button announces current/next theme | Enter/Space; visible ring | 44 × 44; surface/text now change together |
| Adaptive Sampling / Segment Anything | Native tab buttons with selected state | Manual activation; arrows/Home/End focus; Enter/Space selects | Minimum 44px height; selected underline supplements gold |
| Upload image / Upload Custom Image | Existing labelled file inputs | Native file chooser; focus ring on visible label | 44px visible label, native input remains accessible |
| Style: Mosaic, Stained glass, Tiles, Low-poly, Honeycomb | Existing native radio fieldset | Native radio arrows; visible label focus | Minimum 44px; selected underline; original hints retained |
| Measurement detail, brightness/edge weights, Points | Native select/ranges with labels, bounds, values, help | Native arrows; no computation on focus | Minimum 44px target height; output associated separately |
| Grow, Relax ×1, Breathe/Pause, Resample, Show points, Original and density | Existing native buttons/checkbox and pressed states | Existing activation preserved | 44px controls/labels; selected-hover contrast corrected |
| SAM samples, Select multiple, Clear selection | Buttons; sample pressed state now matches existing class | Native activation | Existing sample tiles plus visible “Selected” marker |
| SAM Select by position | Native disclosure, required numeric percentages, button | Tab, edit x/y, Enter/Space selects | Wraps on narrow screens; same real prompt handler as pointer |
| Tutorial stages, Previous / Next, Top | Native buttons; current-step/progress state | Existing stage arrows/Home/End preserved; boundary focus stays in navigation | 44px minimum; arrows move 3px; labels stay still |
| Light / Edges, point and color comparisons | Existing pressed buttons | Native activation; cancel outdated speech | Existing settings and data preserved; underline supplements color |
| Explore the math, comparison parts, Describe this view | Native disclosures | Native Enter/Space; logical following content | Enlarged text wraps; disclosure indicators fit |
| Listen, Pause/Resume, Stop, Replay, detailed math, speed | Labelled button group, native select, concise status | Native activation; disappearing playback controls return focus to Listen | 44px minimum; compact options disclosure |
| Open this view / Close, Saved data / Close / Clear | Native modal dialogs | Escape, initial safe Close focus, opener restoration | Existing scrollable image; safe-area and mobile checks |
| Download mosaic, tour, organization link | Existing native controls | Existing behavior preserved | Tour close is 44px; existing tour tests retained |
| Motion | Native labelled select | Tab/arrows; immediate preference update | Follow device / Reduced / On, wrapping footer |

## B. Improved interactions

Added semantic relationships, reliable native names, clearer focus, non-color selected indicators, safe dialog focus, and a keyboard equivalent for SAM prompt placement. Stage names now derive from their visible contents; the long title is an accessible description. Tutorial announces a concise step/title update rather than reading long paragraphs through live regions. Existing native controls and expensive-computation triggers remain in place.

## C. Motion language

The reusable geometric edge uses a 240ms token for border/shadow feedback. Next/Previous arrows move only 3px; text never scales, rotates, blurs, or moves. Selected controls retain an underline. Theme surface/text colors switch together to avoid transient low contrast. The existing 240ms progress behavior remains.

“Reveal initial points” on Chances draws the exact recorded initial choices as outlined dots over the same map. Reveal/Replay uses one optional 300ms opacity animation; Hide removes it. It neither creates points nor interpolates positions. The description explicitly distinguishes initial choices, later Relax positions, and a possible Grow prefix. The current selection viewing rectangle is preserved and clips outside points. Legacy data without initial points, or saved sets above 1200, do not offer this overlay. The existing point/mosaic canvas pipeline is unchanged.

## D. Read Aloud architecture

`read-aloud.js` binds compact controls to `speech-player.js`, which owns one utterance at a time. It breaks text into short sentence/word-boundary chunks, keeps decimal numbers intact, guards callbacks with an epoch, and detaches callbacks before cancellation. Async `voiceschanged` refreshes the voice list without starting playback. An available English voice is preferred, otherwise the browser default is used with English content language.

Only an explicit Listen or Replay action starts speech. Pause/Resume uses native support; if pause is not acknowledged, cancellation holds the sentence and Resume repeats it with an honest status. Stop cancels immediately. Starting another playback also clears a retained native pause. Startup failures and playback errors expose recovery through Replay. Native engines can vary; these safeguards do not prove every mobile implementation behaves identically.

Changing step, feature/point/color inspection, mathematical mode, source/result, leaving Tutorial, page hide, or document visibility cancels obsolete audio. Resize/theme redraws with identical content do not start or restart speech. Only speed is persisted, never playback state. No microphone API, paid service, audio rendering loop, or new image buffers are introduced. Speech services/voices are browser supplied; offline operation is not guaranteed.

## E. Exact narration source

The model passed from `tutorial-client.js` uses the **same resolved values already assigned to the visible UI**: current title, conditional explanation, conditional insight, `presentation.value`, `inspectionCopy.caption/focus`, current math introduction, and `stepMath` how/equations/why. This includes “Where they started” and “Image colors” alternatives. An active initial-point overlay adds its visible description at playback time. Duplicate exact passages are removed. Internal trace identifiers and navigation/footer content are not included.

Short narration excludes technical math. Reading options provides a separate “Listen to detailed math” action and 0.85× / 1× / 1.15× speeds, default 1×. Voice picker, continuous reading, and simulated word timing were deliberately omitted.

## F. Mathematical speech

`math-speech.js` maps every current equation variant to an explicit interpretation, including the applied saturation factor. It covers mask membership, linear-light conversion, luminance, Sobel normalization, density/empty-mask fallback, ideal versus recorded interval probability, expected counts, Lloyd means, squared distance, sampled colors, color transforms, triangle averages and binary compositing. Unrecognized expressions explicitly request review instead of guessing.

The original expression text remains unchanged in its visible span. Its containing paragraph has `role="math"` and the reviewed accessible label; the raw span is hidden from duplicate speech. This supplies accessible math semantics and an understandable alternative, **not structurally navigable MathML**. Prose has a separate notation lexicon. Formula interpretations are not generated from raw markup. All 38 deterministic execution configurations pass equation coverage and narration/data-preservation checks.

## G. Keyboard and focus

The first tab stop is Skip to main content. Header height is measured so sticky offsets follow wrapping navigation. Controls have scroll margins to clear sticky regions and a three-pixel focus outline. Lens tabs follow manual activation because SAM initializes asynchronously. Tutorial step controls keep their existing arrow/Home/End behavior, announce the new heading, and keep focus in their group when an endpoint disables the initiating button.

Zoom and Saved data focus Close, use native modal containment/Escape, and restore their opener after closing. Playback controls return focus to Listen when the focused control disappears. Expanding native details preserves reading order.

SAM percentage inputs are validated and sent to the same `selectAt(x,y)` handler used by pointer coordinates, including the same clamping, multiple-selection rules, model decode, and existing temporary-circle fallback. No segmentation algorithm changed. No new global keyboard shortcuts were added.

## H. Visual alternatives

Lens canvas semantics now describe the source, actual current point count, selection/prompt status and available interaction. Original/density comparison canvases have image roles; density has an explanatory caption. Tutorial visuals retain their actual source/selection labels and gain caption/focus relationships plus a separate “Describe this view” disclosure using current verified math/context. Zoom inherits the same description. The selected-outline SVG uses explicit attribute toggling so its existing hidden state works on SVG elements. CDF title/description, dashed reference, point legends, captions and data tables remain; column-header scope is explicit. Decorative background/overlays stay outside the accessibility tree.

Descriptions explain the actual mathematical representation; they do not invent subject descriptions of uploaded photographs or claim to identify their objects. A human-provided description would still benefit nonvisual visitors who need the photograph’s subject matter.

## I. Contrast, targets and text

Measured WCAG relative-luminance ratios (rounded):

| Foreground / background | Ratio | Use |
| --- | ---: | --- |
| `#0f2233` / `#f5f8fc` | 15.20 | Light main text |
| `#4a5a6a` / `#f5f8fc` | 6.66 | Light secondary text |
| `#ffffff` / `#2774ae` | 5.01 | Light Listen/action fill |
| `#003b5c` / `#ffd100` | 8.07 | Gold selected controls |
| `#896500` / `#ffffff` | 5.35 | Darkened gold text endpoint |
| `#6d8093` / `#eaf1f9` | 3.58 | Light control edge |
| `#e7eff7` / `#112536` | 13.48 | Dark main text |
| `#a3b6c8` / `#17324a` | 6.34 | Dark secondary/disabled text |
| `#003b5c` / `#8bb8e8` | 5.68 | Dark action fill |
| `#7895af` / `#17324a` | 4.22 | Dark control edge |
| `#daebfe` / `#112536` | 12.89 | Dark focus indicator |

Existing fonts/palette are retained. Disabled controls use opaque surfaces/readable labels instead of low opacity. Selects and ranges have 44px minimum height; visible file/radio labels retain their targets. Navigation/disclosures avoid fixed text-clipping heights and wrap when enlarged. The Lens title, tabs and source controls also reflow at doubled text sizes. The Motion select uses short options so it fits at doubled text size. Automated contrast results still include manual-review items for complex/gradient/canvas content.

## J. Reduced motion

The default follows the OS. Footer Motion → Reduced pauses background motion and removes decorative transitions/reveal animation; On explicitly enables motion. The preference is restored before first paint and applied across Astro navigation. `motion-preference.js` is the common effective preference consumed by the existing backdrop, Lens motion helper and Tutorial. No second theme system, duplicate backdrop, or computation remount is created. Focus, underlines, numeric progress, descriptions and all actions remain usable without animation.

## K. Automated results

- `npm test`: **334 tests, 24 files passed**, including 49 new focused accessibility/narration/speech/reveal/preference checks and the original 285 tests.
- `npm run build`: passed.
- Axe-core **4.14.1**, WCAG 2 A/AA, 2.1 A/AA, 2.2 AA and best-practice tags: no violations in the final four-view audit and five expanded Lens/Tutorial/SAM configurations. “Incomplete” contrast checks require human assessment. Axe was unpacked under ignored QA output, not added as a production dependency.
- **35 interaction assertions** passed, including supported/missing speech APIs, valid replacement-result cancellation, error/replay recovery, repeated Play, page hide, focus return and no autoplay. Browser assertions exercise actual skip/tab/range activation, selected states, native disclosure state, step focus, dialog focus, dynamic math semantics, speech lifecycle/cancellation/fallback, reduced motion, and unchanged computation fingerprints.
- Native speech API presence was probed separately. Chromium exposed both native APIs but returned an empty initial voice list. Playback lifecycle tests use controlled engine/utterance doubles and do not establish audible voice quality.

Local evidence (ignored generated output): `before.json`, `after.json`, `interactions.json`, `readability.json`, `responsive.json`, `production.json`, `scope-verification.json` and screenshots under `output/playwright/accessibility/`. Re-run saved scripts through that folder’s `run.py`; the development server uses port 4380 and production preview 4381. The Vitest coverage is committed-source-ready in `src/lib/trace/accessibility.test.js`; generated QA artifacts are not a runtime dependency.

## L. Browser QA

Isolated, nonpersistent Chromium contexts were used; no real user browser profile was accessed.

- **935 responsive assertions / 132 observations** passed across 390×844, 430×932, 768×1024, 1024×768, 1440×900 and 1920×1080, light/dark, expanded/collapsed math, landscape/portrait whole-image and genuine model-selected SAM workflows. SAM selection was made with the numeric keyboard interface, not a fake mask. Trace hashes, ROI, source/output sizes, persisted result and document/backdrop identity stayed stable across presentation changes.
- **20 readability assertions / 13 observations** passed: expanded-control axe scans; independently doubled computed text sizes and line heights on Tutorial at widths 1440, 768, 390 and 320 and on Lens at 1440, 390 and 320; no page overflow or clipped control labels; user and OS reduced motion; explicit replay animation. This is a text-resize simulation, not physical Safari pinch zoom or a certified substitute for browser/OS zoom testing.
- **13 production assertions** passed in mobile touch emulation at 390×844 / device scale 3: empty state, Low-poly stages, Next/Previous, math preference, keyboard stages, zoom, persistence and a simulated additional 24px bottom safe area.
- Screenshots were visually inspected for desktop/mobile board continuity and control placement. Automated assertions check sticky controls and captions, not just screenshots.

## M. Screen-reader status

No physical VoiceOver + Safari (macOS/iOS), NVDA + Chrome/Firefox, or other human assistive-technology session was available for this work. They were **not tested**. Semantic names/roles/relationships, keyboard focus and concise announcements were reviewed through source/browser assertions. These do not prove real AT pronunciation, announcement timing, math navigation, or coexistence with browser speech.

## N. Remaining barriers and limits

- Subject-level descriptions of arbitrary uploaded photos are not generated. SAM’s position inputs provide equivalent prompt execution, but identifying the intended object nonvisually still needs a useful image description or human assistance.
- Mathematical alternatives use reviewed labelled math roles; structural expression navigation is a future enhancement requiring real AT validation.
- Native voice availability, gesture restrictions, pause behavior and long playback need physical iOS/Android/Safari/Firefox review. Resume can repeat a sentence where native pause is unavailable. Speech cancellation is owned by this Tutorial; this feature does not coordinate with unrelated speech from other pages/apps.
- Canvas/gradient contrast, forced-colors perception, all individual style outputs, actual browser zoom, first-visit tour/portal with AT and exhibition noise conditions still need human review.
- Overlay reveal is intentionally limited to recorded sets at most 1200; the existing points stage remains available for all supported saved results.

## O. Exact source files changed

Modified:

- `src/components/PhotoRail.astro`
- `src/components/SamMosaicDemo.astro`
- `src/components/Stage.astro`
- `src/components/VoronoiMosaicDemo.astro`
- `src/components/tutorial/ComputationTutorial.astro`
- `src/layouts/Layout.astro`
- `src/lib/backdrop-controller.js`
- `src/lib/motion.js`
- `src/lib/trace/saved-data-privacy.js`
- `src/lib/trace/tutorial-client.js`
- `src/pages/index.astro`
- `src/styles/global.css`

Added:

- `src/lib/motion-preference.js`
- `src/lib/trace/accessibility.test.js`
- `src/lib/trace/math-speech.js`
- `src/lib/trace/read-aloud.js`
- `src/lib/trace/recorded-reveal.js`
- `src/lib/trace/speech-player.js`
- `docs/ACCESSIBILITY_AND_INTERACTION.md`

## P. Human review before exhibition

1. With VoiceOver/Safari and NVDA, traverse headings/landmarks, upload, styles, tabs, sliders, SAM position inputs, stage changes and native disclosures. Confirm visible labels match announced names and focus is never obscured.
2. Review each equation’s spoken interpretation and labelled math with a mathematics educator and screen-reader user; assess need for structural MathML.
3. On physical iPhone/iPad/Android, listen to short and detailed narration, pause/resume/stop/replay, change steps/results rapidly, switch apps and navigate away. Confirm silence on arrival/reload and acceptable English voice fallback.
4. Test actual 200% browser/OS text enlargement, narrow reflow, high-contrast/forced-colors modes and touch targets. Confirm reduced background behavior before and after navigation.
5. Ask a first-time visitor to make a result, explore it, listen/stop, open math and return to Lens. Include nonvisual users and evaluate photo descriptions and SAM prompt discoverability.

## Q. Mathematical/source preservation

Baseline SHA-256 comparison confirms **18 critical source files unchanged**, including every Lens algorithm module, SAM/mosaic workers, `education.js`, `steps.js`, `presentation.js`, display assets, trace visuals and session persistence. Original formula arrays, titles, educational paragraphs, dynamic content models and existing calculation tests are unchanged. Existing captions/legends remain; the density caption is supplemented with interpretation, not a different computation.

Browser fingerprints cover source/features/density/CDF, selection, parameters/style, initial/current sites, geometry/colors, original/region/final pixels. They remain identical through narration, reveal, responsive layout, themes and motion preference changes. The real SAM workflow and restoration pass. New reveal/narration tests assert no random-number consumption or trace mutation. The generated worker names/hashes remain `mosaic.worker-BhnyZiS4`, `sam.worker-C2l8Co5Z`, `tutorial-processing.worker-BMf-S79H` and `checkpoint.worker-CW3ILfjL`.

No mathematical output change is intended or observed. `main` remains `0b1e682215b0d08eb43a8d9dea134e9df7e4497d`.

## Reference guidance

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): accessibility target and review criteria.
- [WAI-ARIA APG tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/): tab/panel relationships and keyboard focus model.
- [WAI-ARIA APG slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/): labelled values and native keyboard behavior.
- [MDN SpeechSynthesis](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis): native synthesis, voice discovery and lifecycle APIs.
