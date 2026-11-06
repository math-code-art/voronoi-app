# Tutorial reading preference and saved-data refinement

Implemented on `feat/learn-tutorial`, 2026-11-06. Existing uncommitted work was retained. HEAD and `main` still point to `5df887a884532e65eb21fb194c2b3b0ef78a7b8e`. No commit, push, merge, or deployment was performed.

## Reading behavior

`src/lib/trace/tutorial-preferences.js` owns the tab preference independently of step and result IDs. The mounted Tutorial uses `mathExpanded`; explicit summary clicks (including native keyboard activation) update it and `sessionStorage['vorolens-tutorial-preferences']`. Module memory is the fallback when session storage is restricted. A fresh session without a stored choice starts collapsed. An older same-result `mathOpen` view preference is migrated once; subsequent explicit choices win.

Next, Previous, the direct stepper, keyboard navigation and inspection controls retain the same choice. Refresh and ordinary Lens/Tutorial navigation retain it in this tab. **A new Lens result also retains the display preference** while replacing the trace, inspection analysis and educational content with the new result's data. No result data is stored in the preference record. A step without mathematical content hides its panel without clearing the preference. Clearing saved results removes the saved result and old per-result Tutorial view through the existing clear function; the independent display preference remains.

`src/lib/trace/reading-anchor.js` measures the visible reading region before a step change. When expanded mathematics occupies the reading area, its heading is the anchor. A heading already above the viewport is placed below the sticky header and journey strip for the next explanation. Otherwise a visible main explanation/image/title anchors the main reading context. Readers below the educational content are left alone.

After synchronous content and stage layout updates, one `requestAnimationFrame` restores the chosen element's viewport position before painting. It measures actual element geometry rather than preserving absolute scrollY. Rapid navigation reuses the first pending anchor; wheel/touch scrolling cancels a queued adjustment. Cleanup cancels the frame and listeners. Native overflow anchoring is disabled within the Tutorial so it does not compete with the explicit adjustment. There are no layout timeouts, math height reservations, nested math scrolling or extra blank-space padding. Existing safe-area-aware fixed navigation and footer clearance remain.

Natural document bounds still apply. In the 1920×1080 Color→Result check, the short Result explanation reached the document's maximum scroll position: its heading moved 105 CSS px downward and remained visible below the sticky strip. All other tested transitions held the heading within 0.5 CSS px. The implementation deliberately does not add blank space to force an exact position at the end of a short document.

## Saved results and privacy

The Tutorial's entire public “Saved work & recovery” accordion, explanatory paragraphs, large buttons and associated spacing were removed. Its diagnostic download button was removed. The blanket saved-ready banner was removed as well. A small “Your previous result has been restored.” note now follows a genuine successful restoration status, once per restoration object; it disappears on step navigation and does not repeat on ordinary route visits. Storage failures and interrupted-change/paused-animation notices remain truthful. Initial recovery status is reapplied after the trace mounts so an early storage failure is still visible.

There was no existing product Settings/Privacy screen. The shared application footer now offers a small **Saved data** entry on both Lens and Tutorial. It opens a short native dialog with **Clear saved results on this device**. A separate native confirmation is required before invoking the existing `clearSavedWork()` operation. Cancel performs no clear. The explanation covers browser-stored work, the active result remaining in memory until refresh/close, untouched original files, the lack of permanent-backup guarantees, and future Lens changes possibly saving again.

The existing clear operation still clears the application checkpoint and compatible legacy trace store, cancels pending saves, forgets the active saved frame and clears the old result-specific view/diagnostics. It retains the current result in memory. It does not clear unrelated browser storage. The source-image download features in Lens are unchanged.

Automatic saving, checksums/schema validation, source-Blob verification, mask/object selections, applied parameters/styles, actual sites and geometry, last-successful-frame retention and workspace restoration remain. One error-handling fix was necessary during storage QA: a synchronous `IDBObjectStore.put()` failure inside an asynchronous request handler now aborts/rejects cleanly instead of also escaping as an uncaught exception. This changes no record format or calculation.

Recovery-report generation remains **development only** through:

```js
document.querySelector('#computation-tutorial')
  .__voroLensDiagnostics.downloadRecoveryReport()
```

The function has an explicit development guard; the diagnostic handle is absent in production. The downloaded JSON contains diagnostic activity/metadata, not image or selection pixels. It has no public button and is not an artwork download.

## Files changed in this refinement

| File | Change |
| --- | --- |
| `src/components/tutorial/ComputationTutorial.astro` | Remove recovery accordion/styles; add contextual restoration note; disable competing native scroll anchoring |
| `src/lib/trace/tutorial-client.js` | Shared preference integration, anchored step navigation, conditional math visibility, genuine recovery feedback, dev diagnostic hook |
| `src/lib/trace/tutorial-preferences.js` | New tab-level preference owner, legacy migration and content check |
| `src/lib/trace/reading-anchor.js` | New reading-region selection and frame-based element anchoring |
| `src/layouts/Layout.astro` | Add the shared footer privacy component; preserve existing layout/theme styles |
| `src/components/SavedResultsPrivacy.astro` | New small footer entry and native data dialog |
| `src/lib/trace/saved-data-privacy.js` | New dialog lifecycle, confirmation and existing clear-operation integration |
| `src/lib/trace/recovery-controls.js` | Replace public recovery binder with guarded dev report download |
| `src/lib/trace/checkpoint-store.js` | Catch/abort/reject synchronous IDB write failures |
| `src/lib/trace/reading-preference.test.js` | Preference, empty-content and reading-anchor coverage |
| `src/lib/trace/checkpoint-errors.test.js` | Asynchronous request-handler write failure regression |
| `docs/qa/reading/{run.py,browser.pw.js,privacy.pw.js,selected.pw.js}` | Isolated CLI browser checks |
| `output/playwright/tutorial-reading/` | JSON evidence, settled mobile/desktop screenshots and developer report |
| `docs/TUTORIAL_READING_PREFERENCE.md` | This report |

All five pre-existing files changed by this refinement were identified against a SHA-256 baseline taken before edits. Other pre-existing files, including Lens engine/rendering/motion, mathematical education modules, slider code, theme styles, earlier reports and earlier QA artifacts, remain byte-identical to that baseline. No files were deleted. The session persistence module itself was not modified.

## Validation

- `npm test -- --reporter=dot`: **194 tests passed, 13 files**, including all 183 existing tests.
- `npm run build`: passed.
- `git diff --check`: passed.
- Browser checks: **281 assertions**, no uncaught browser errors in the final runs. All app visits and storage mutations occurred in newly created nonpersistent BrowserContexts; CLI launchers remained on `about:blank`. Existing browser profiles and saved checkpoints were not opened or changed by QA.

| Viewport | State, direct/Next/Previous navigation, main/math anchors, refresh/routes | Touch / flow / footer |
| --- | --- | --- |
| 390×844 | Passed | Touch taps, double tap, scale 1, normal flow, safe navigation, 44px footer gap |
| 430×932 | Passed | Touch taps, double tap, scale 1, normal flow, safe navigation, 44px footer gap |
| 768×1024 | Passed | Normal flow, readable formulas, safe navigation, 44px footer gap |
| 1440×900 | Passed | Normal flow, readable formulas, safe navigation, 44px footer gap |
| 1920×1080 | Passed, with natural document-end clamp described above | Normal flow, readable formulas, safe navigation, 44px footer gap |

`browser.json` contains 227 assertions and measured anchor positions. Checks cover opening Step 1, two Next actions, collapsing, Previous actions, direct selection, inspection changes, short/long explanations, deep math reading, main-image reading in both states, refresh, a real background/foreground tab switch, route cycles and a new Low-poly result. Checkpoint checksum and SHA-256 source/original/density/CDF/chosen-site/current-site/geometry-label/final hashes remain identical across exploration, refresh, backgrounding and Lens→Tutorial→Lens→Tutorial. Zero Math.random calls occurred during educational navigation/inspection.

`selected.json` contains 23 assertions using an actual SAM model selection and applied Glass style. The nonempty mask, prompts and object state, source identity and source-Blob digest, mode/style/parameters, full trace checksum and individual source/feature/density/CDF/sites/geometry/colors/final fingerprints survive exploration, refresh and route cycles exactly. The restored Lens canvas matches the captured final RGBA byte for byte. Keyboard Enter/Space toggling and arrow step navigation retain the preference. Development report downloading succeeds without a public button.

`privacy.json` contains 31 assertions: footer discoverability, required confirmation, unchanged checksum/current canvas on cancellation, intended snapshot removal on confirmation, retained current run/frame/final pixels, no resaving the forgotten frame during ordinary navigation, truthful empty state after refresh, unrelated IndexedDB/localStorage/sessionStorage retention, failed clear, blocked saving and quota failure. Restricted-storage paths retain actual in-memory results and never claim a successful restore. No uncaught error remains in these final scenarios.

Screenshots were inspected for mobile math, selected-result math, large desktop math, settled footer spacing and the centered privacy dialog. Previous/Next, progress, direct navigation, Back to Top, actual process images and Lens synchronization remain in place. Math expansion redraws captured artifacts only; it never invokes Lens resampling.

## Limits and local access

QA uses Chromium desktop/mobile emulation, including touch. Physical iOS/Safari behavior, OS tab eviction and nonzero hardware safe-area insets were not tested on a device. Storage availability still follows browser permissions/capacity; display preferences use memory when session storage is blocked and then cannot survive a full reload. Document-end clamping can move a short section's heading while keeping it readable.

The existing Astro host configuration remains intact. Current LAN address: **http://192.168.10.68:4321/** (Tutorial: **http://192.168.10.68:4321/tutorial**). Other devices must be on the same reachable network; device connectivity was not tested here.

No Lens mathematics, mathematical explanations, slider mappings or teammate theme code were changed. No computation trace was fabricated. All browser results came from actual Lens computations. `main` was not modified; no commit, push, merge or deployment occurred.
