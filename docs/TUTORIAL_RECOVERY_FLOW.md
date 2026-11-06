# Tutorial recovery and natural content flow

Implementation milestone, 5 November 2026. Branch: `feat/learn-tutorial`. No commit, push, merge or deployment. Existing uncommitted teammate work was preserved. `main` remains at `5df887a884532e65eb21fb194c2b3b0ef78a7b8e`.

## A. Result-loss investigation

**VERIFIED before this change:** on the actual LAN HTTP origin, generate/upload a Lens result, open Tutorial, then refresh. Tutorial became empty while IndexedDB was available. The browser reported `isSecureContext: false`, `typeof crypto.randomUUID: 'undefined'`, and no old persistence tab key. The old session key required `crypto.randomUUID()` and silently returned null when that API was unavailable. This disabled its storage path on the phone-facing HTTP origin.

**VERIFIED in code:** the previous snapshot was queued only during the Lens/Tutorial handoff. It used a delayed write without awaiting completion before navigation. There was no source Blob restoration into Lens, no complete checkpoint validation, and the live-Lens guard could prevent loading saved work. Temporary empty/incomplete state and late asynchronous work needed explicit protection.

**VERIFIED during implementation:** opening Lens from a freshly reloaded SAM Tutorial could let default Adaptive initialization clear the restored SAM selection before adapters mounted. A browser regression reproduced this; initialization now preserves the restored mode. Focused unit tests cover initial mounting versus an explicit user mode change, and hidden/visible lifecycle handling.

**VERIFIED reload trigger, without attributing the original phone report:** touching the Tutorial Astro source triggered a Vite full reload. The new report recorded `dev-full-reload`, a new document boot and `navigation: reload`; the exact run/frame survived.

**UNVERIFIED:** the original intermittent iPhone reload's initiating event, Safari memory eviction, OS termination, device-specific WebKit failures, or an expensive computation error. Desktop emulation did not reproduce an unrequested production reload. Navigation Timing reports `reload` for multiple causes; it cannot reliably distinguish a user's Refresh from a browser-initiated reload. No claim is made that IndexedDB prevents the browser from reloading.

## B–E. State, persistence, restoration and trace integrity

The existing shared trace store remains the authority. A device-local IndexedDB database, `vorolens-workspace` v1, holds one `checkpoints/current` record with checkpoint schema **2**, containing the existing trace version **1**. Keeping this separate from the old database avoids a blocked upgrade while an older page holds its connection. Compatible legacy records from `vorolens-trace/latest` can migrate. Clearing saved work clears both stores.

A snapshot contains the actual source identity and working RGBA; original image Blob when available; selected mode and style; applied weights and seed count; luminance, edges, density and CDF; original sampled sites and current rendered sites; ownership labels, color arrays, Delaunay geometry where used; relaxation history/targets; mask identity, union, prompts and individual masks; original background, transparent region layer and exact final canvas; and source/run/frame/realization identities. No replacement random sites are generated during restoration.

The source Blob is retained once in the workspace record. For built-in images it is fetched from the same origin. A procedural source needs no original uploaded file: its actual recorded working pixels remain available. If a legacy source file cannot be reopened, the recorded output background is used as an equivalent for display. SAM then requires the original upload before requesting new model selections. A legacy union without individual object masks remains intact; individual editing requires selecting an object again. Model embeddings and in-flight decoder requests are not persisted. Reloading model embeddings does not replace the saved mask or resample its sites. Presentation animation restores paused at the saved frame, rather than pretending an interrupted animation ran to completion.

Successful idle Lens frames queue a checkpoint after a 350 ms coalescing interval. Tutorial handoff pauses motion, captures the actual frame and awaits the queued transaction through Astro's preparation loader. Background/pagehide flushes are additional best-effort backups, not the sole save mechanism. Continuous animation retains the previous durable checkpoint until it settles or is captured during navigation/backgrounding. An immediate browser/OS kill before a new transaction completes can still leave the previous valid checkpoint.

Writes use one atomic IndexedDB transaction. A sequence ticket prevents older asynchronous preparation from committing after a newer request or clear. Captured times reject older records across writers. Incomplete frames, null selections and failed requests never replace the saved valid result. Reads validate versions, identities, dimensions, array lengths, finite maps/sites, CDF, labels, mask hash and a checksum of the complete record. A separate digest validates original Blob bytes when present. These checks detect accidental corruption; they are not cryptographic tamper protection.

Loading prefers current in-memory work, then validates and rehydrates the persisted snapshot. Lens adapters copy recorded arrays and display recorded final pixels; they do not rerun feature extraction, sampling, Lloyd relaxation or rendering to reopen the checkpoint. Only the search grid is rebuilt from the recorded sites for future edits. Applied controls, mode, filename, mask and style are restored. A tiny same-run view preference preserves Tutorial step, inspection options and expanded math. New edits follow the original dependency rules and produce a new real run/frame.

Saving is bounded to one current record and **64 MiB of binary artifacts plus source Blob**. Oversized work stays usable in memory with a saving warning. Quota, unavailable/private storage, corrupt records and version mismatches produce recoverable messages. A failed write preserves the previous committed snapshot. Storage is per browser and origin: localhost, the LAN IP, different ports and production do not share saved work. Browsers may evict site data; this is not a permanent backup. No new external image service was introduced. Existing SAM model delivery remains unchanged.

The Saved work & recovery disclosure includes clear and report-download controls even when the trace is empty. Clearing removes saved data and pending writes while retaining the open in-memory frame; a later new result/edit may save again. Recovery reports contain a bounded 40-event lifecycle/storage ring, IDs and navigation metadata, with no image, mask or computational buffers. Reports identify known Vite reloads, route swaps, visibility, pagehide/pageshow and storage failures. They do not assert an unknown Safari reload cause.

## F–K. Touch, content, navigation and aspect ratio

Tutorial buttons, direct stepper items and disclosures use `touch-action: manipulation`; navigation targets are at least 44 CSS pixels tall. There are no duplicate touch/click handlers or global zoom restrictions. The viewport still specifies only `width=device-width, initial-scale=1.0`, preserving pinch zoom. Keyboard, arrow-key stepper navigation and disabled-button footprints remain intact. Astro's brief route transition still completes before the page becomes interactive.

Desktop retains two columns: the aspect-correct actual visualization/caption on the left; title, concise explanation, inspection controls, key idea and expandable math on the right. Mobile uses title, image and explanation in one column. Explanation containers have natural height and visible overflow. How it works expands the document; there is no internal explanation scroll area. Mathematical prose wraps within the column. Only the direct stepper and deliberate full-size pixel inspector have independent scrolling.

Previous/Next occupy a separate fixed bottom bar (the requested sticky behavior): aligned to the main content on desktop, full width with safe-area padding on mobile. It stays available throughout long explanations. Tutorial and footer bottom padding allow final content to scroll above it. The image column is not sticky. Its size derives from viewport, available column and source aspect ratio, with the established display caps. Reserving only the maximum applicable heading height keeps the mobile image position stable across step titles. Expanding explanations does not constrain overall page height or change the image frame.

Portrait, tall portrait, square, landscape and wide images keep their native aspect ratio and coordinate alignment. Views remain read-only consumers of the exact trace. Step/inspection changes, disclosures and scrolling do not call Lens computations.

## L. Validation and evidence

`npm test`: **87 tests passed across 6 files** (63 existing checks plus 24 recovery/regression tests). `npm run build`: passed. `git diff --check`: passed. The focused tests cover exact Adaptive/SAM array rehydration without sampling or feature calculation, stale writes, incomplete frames, corrupt artifacts/identities, source Blob corruption/decode fallback and URL cleanup, quota/private restrictions, size limits, clear races, legacy compatibility and the SAM initial-mode regression.

Real Chrome browser automation tested the built application with actual uploads and actual SlimSAM inference. Scripts are in `docs/qa/recovery/`; JSON and screenshots are in `output/playwright/tutorial-recovery/`. To rerun, start a built preview on port 4339, then run `python3 docs/qa/recovery/run.py`. Set `PWCLI` if the Playwright CLI wrapper lives elsewhere. SAM checks require the existing model download to be available; no model response is mocked. The HMR check was a separate real-source mtime change on the development LAN origin.

| Scenario | Observed result | Evidence |
| --- | --- | --- |
| A: Lens → Tutorial → Lens → Tutorial | Same run, restored uploaded filename, byte-identical Lens final canvas | `navigation.json` |
| B: refresh | Same source/run/frame and density/site/label/final hashes; same step and inspection preference | `navigation.json`, `lan.json` |
| C: background/foreground and remount | Same run/document after tab switching and Chrome freeze/resume; Astro remounted Tutorial without a document reload. This automation context did not emit hidden/visible events; a focused unit test verifies those handlers. | `lifecycle.json` |
| D: new parameter | Latest successful frame with changed weight, new run and matching source | `navigation.json` |
| E: real SAM region | Same union identity/hash, sites, density and final after refresh, Lens reopen and model reload. Parameter editing retains the union and source while producing a new run | `sam.json` |
| F: rapid taps | Next/Next advances two stages, Previous/Previous returns two; repeated taps preserve run, document time origin and viewport scale 1; Enter still works | `mobile.json` |
| G: storage failure/corruption | Blocked/quota storage retains in-memory work; reload truthfully shows no recoverable result; corruption/version mismatch rejected; clear recovers | `failures.json` |
| H: reload during pending image decode | Previous completed uploaded source/run restored; no partial new image presented as complete | `failures.json` |
| Development full reload | Actual Vite event, changed document time origin, same saved run/frame | `hmr.json` |

The layout matrix covers **35 shape/viewport pairs**, with five stages per pair (175 measured stage views), plus expanded How it works. Viewports: 360×800, 390×844, 430×932, 768×1024, 1024×768, 1440×900 and 1920×1080. Assertions check stable document-coordinate frame bounds, stable viewport-coordinate nav bounds, zero horizontal page overflow and natural expanded content height. Expanded density explanations grew by 134–246 CSS pixels depending on width; explanation overflow remained `visible`.

Representative screenshots: `mobile-touch-390.png`, `mobile-photo-390.png`, `desktop-1440.png`, `portrait-360.png`, `tall-390.png`, `square-430.png`, `landscape-768.png`, `landscape-1440.png`, `wide-1920.png`, `sam-mask-390.png`. Full-page captures may place fixed/sticky bars at the captured scroll offset; the dedicated mobile/desktop viewport captures show their actual viewport positions.

## M. Actual development URLs and iPhone follow-up

The existing `npm run dev` command remains `astro dev --host 0.0.0.0`. Verified HTTP 200 responses on:

- Local: http://localhost:4321/
- Network (current en0 address): http://192.168.10.68:4321/
- Phone Tutorial: http://192.168.10.68:4321/tutorial

The production build was checked locally at http://localhost:4339/; nothing was deployed.

A physical iPhone Safari was **not available**. On the same Wi-Fi, open the Network URL, upload a photo, generate a result, open Tutorial and wait for Saved work & recovery to say saved. Tap Next/Previous rapidly, open How it works, background Safari, return, refresh, and reopen Lens. Repeat with a SAM region once the model is ready. If an unexpected reset/reload occurs, download the recovery report before clearing site data and record whether it followed a tap, app switch, refresh or a developer source edit. Safari Web Inspector can supplement the report. Test pinch zoom separately on the device; allowed metadata and Chromium scale checks do not prove every iOS gesture behavior.

## N. Remaining limits and exact change scope

No remaining reproducible loss was observed in the automated scenarios above. Physical Safari eviction, real mobile background/foreground visibility behavior, browser chrome/safe-area behavior and device-specific double-tap behavior remain validation gaps. Persistence cannot recover data removed by the browser or a snapshot that never committed. An unsupported/private origin cannot promise recovery after closing the page; the UI says so. Legacy records may lack a full source file or individual SAM object masks, with the editing limits described above.

Changed existing source files in this milestone:

- `src/pages/index.astro` — distinguish initial default markup from an explicit mode switch.
- `src/components/VoronoiMosaicDemo.astro`, `src/components/SamMosaicDemo.astro` — source/workspace capture and exact adapter restoration; SAM model reload preserves the applied selection.
- `src/components/tutorial/ComputationTutorial.astro` — natural content layout, dedicated bottom navigation, touch behavior and recovery controls.
- `src/lib/trace/session.js`, `src/lib/trace/lens-bridge.js` — shared restoration, atomic-save lifecycle and navigation coordination.
- `src/lib/trace/tutorial-client.js` — same-run view restoration, stable title/frame sizing and normal document flow.
- `src/lib/trace/stage-layout.js`, `src/lib/trace/audit.test.js` — remove obsolete fixed explanation-height calculation/assertion.

Added source/test files: `src/lib/trace/checkpoint-store.js`, `recovery-record.js`, `restore-workspace.js`, `diagnostics.js`, `recovery-controls.js`, `recovery.test.js`, `lens-bridge.test.js`. Added this report, reproducible browser scripts and the evidence directory. No dependency changes. Existing Lens mathematics, worker algorithms, slider mappings, presets and global/theme files are byte-for-byte unchanged relative to the task-start baseline, including earlier uncommitted changes in those files.
