# Tutorial interactions and Lens live controls

Implemented on `codex/interaction-live-controls`, based on `ae53a0f`.

## Tutorial control inventory

| Controls | Available feedback and behavior |
| --- | --- |
| Skip link, VoroLens logo, Lens and Tutorial, Return to Lens, organization link | Underline, hover and press wash, and keyboard outline. The current page retains its accent edge. |
| Theme toggle and footer Motion preference | Hover/press feedback and keyboard outline accompany the existing theme label and native select. |
| Stage strip, including optional Selection, Settling, Triangles and Selected effect steps | Mouse hover highlights the row and number. The current step uses gold, an underline and an inset edge, with the existing `aria-current`. Keyboard focus stays visible inside the horizontally scrollable strip. |
| Previous, Next and Back to top | The active arrows on Previous and Next move 4px on mouse hover or keyboard focus. The buttons remain stationary. Disabled endpoints retain readable text and use a dashed edge. Back to top retains its heading focus destination. |
| Explore the math, Reading options, Describe this view and Compare 16 equal-area parts | The full summary row responds on hover and press. The plus or chevron changes when expanded. Native disclosures continue to expose expansion state. |
| Listen to this step, Listen to detailed math, Pause, Resume, Stop, Replay and Playback speed | The Listen button has an active edge during startup and playback. Paused playback highlights Resume in gold. Status text communicates playback state. Existing guided narration, speed and keyboard controls continue to drive the player. |
| Light / Edges, Your Lens points / Where they started, Show points on chances, Style colors / Image colors | Shared feedback and selected underline/edge accompany the existing pressed state. The underlying visual switches directly to the requested model output. |
| Reveal/Hide initial points, Replay reveal, Retry this view | Shared button feedback. Reveal retains its pressed state and Retry remains conditional on the existing error handler. |
| Open this view, Close and focusable enlarged image | Shared button feedback and a visible inset focus outline on the scrollable image. The native dialog retains Escape and opener focus return. |
| Saved data, Close, Clear saved results, diagnostic Download troubleshooting log | Shared feedback covers the footer trigger and dialog actions, including the conditional diagnostic download. The Tutorial canvas itself has image semantics. Enlargement starts at Open this view. |

The same navy, blue and gold tokens serve light and dark themes. The system uses inset washes and edges, keeping the foreground legible during theme changes. Timing is 120ms for press, 180ms for hover and 240ms for selected edge feedback. Hover applies to fine pointers. Touch uses press feedback and the persistent selected styling. A 3px keyboard outline remains available in both themes. Reduced-motion settings remove directional and step-number movement while preserving visible state. The existing step progress, math reading position and disclosure preference still use their own state.

## Lens workspace

Both modes use the same `LensShell` disclosure and workspace. More controls is a native summary directly after the preview. Opening it scrolls the workspace below the site header. Its sticky header shows Collapse when open, including when the controls are scrolled. Closing restores the normal page flow. Samples, upload, presets, SAM selection options and download stay outside the adjustment panel.

- On desktop and wider landscape layouts, the workspace gives roughly two thirds of its width to the image and one third to the dock. The full image fits inside the existing mat. Only the dock scrolls within the workspace.
- On portrait tablets and phones, the image sits above the dock. The workspace uses dynamic viewport height with a viewport fallback and bottom safe-area allowance. Short portrait screens reduce the preview height to leave room for slider input. Compact landscape viewports at least 520px wide use the side-by-side layout.
- The existing brightness, edge and point-count inputs and outputs appear once in the dock. Their IDs, ranges, increments, defaults, preset bindings and keyboard behavior are retained. The numbers sit beside their labels. Native slider tracks use the theme accent and the focused row gets an additional border and surface change.
- The real mounted mosaic canvas stays visible throughout adjustment. SAM uses its existing hit testing and model, including the existing coordinate conversion from the live canvas bounds. Opening the dock does not run segmentation. Adaptive's Original and density comparison remains in More controls.

## Preview update lifecycle

Input immediately updates the existing value display and marks the preview as updating. A shared scheduler coalesces input into one adjustment per animation frame and invokes each mode’s existing density, resample, partition and color assignment path. The previous image remains visible during processing. The existing renderer keeps one job in flight and the newest waiting job. When a newer slider event arrives, obsolete bitmaps are rejected, including replies from a worker that was terminated. The status returns to Live preview once the current frame is presented. Before capture or suspension, any queued adjustment runs once and the renderer flushes the corresponding frame.

The workspace adds neither a rendering loop nor a canvas. The existing high-resolution settled render and checkpoint lifecycle are retained. Adaptive’s comparison canvas reuses its density buffer at the same measurement dimensions and only paints while both the comparison and the dock are open. Browser testing confirmed the same frame ID before and after opening and closing, changed pixel fingerprints after slider drags, final values matching the recorded parameters, and the same SAM mask and prompts across adjustments. Frame pacing and memory were not profiled on physical hardware.

## Verification

- `npm test` passed all 394 tests in 28 files. Five new regression tests cover coalescing, capture-time flush, outdated input and worker replies, and latest-frame presentation.
- The production build and `git diff --check` passed. The existing content, narration, trace and mathematical correctness suites passed.
- Chromium Lens QA passed 130 assertions across 37 observations. It covered Adaptive portrait and SAM landscape input, native mouse dragging, mobile emulated touch dragging, keyboard input, rapid values, reopen, independent mode values, theme switching and dock scrolling. A real SAM model selection was made by clicking the displayed canvas with the dock open.
- Chromium Tutorial QA passed 37 assertions across 17 observations. It covered keyboard focus and stage navigation, progression, endpoint disabling, math and comparison disclosures, conditional visualizations, zoom and saved-data dialogs, audio state controls, speed, return to top and restoration of the same Tutorial frame after reload. Audio playback lifecycle was exercised with a controlled speech engine.
- Both modes and both themes were checked at 390×844, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080 and 667×375. Lens additionally passed at 568×320 and 320×568. The fitted preview and reachable slider had no page-level horizontal overflow in the tested workspace sizes.
- Axe reported zero violations in the three checked Tutorial states. It flagged contrast for manual review where it could not establish the background. Keyboard testing used Chromium. Physical mobile browser chrome, device rotation, native speech audio, and assistive technology were outside this run. At constrained heights, use the controls scroll area to reach later controls, including the measurement and motion actions.

## Screenshots

Local captures and browser assertion logs are in `output/playwright/live-controls/`.

| State | Capture |
| --- | --- |
| Tutorial light step hover and keyboard focus | [Stepper](../output/playwright/live-controls/tutorial-light-stepper.png) |
| Tutorial dark navigation | [Previous and Next](../output/playwright/live-controls/tutorial-dark-navigation.png) |
| Expanded math and active narration | [Math disclosure](../output/playwright/live-controls/tutorial-dark-expanded-math.png), [Read Aloud](../output/playwright/live-controls/tutorial-dark-playing.png) |
| Desktop docks with adjusted results | [Adaptive](../output/playwright/live-controls/vdemo-1440.png), [SAM](../output/playwright/live-controls/sam-1440.png) |
| Phone docks and internal scroll | [Adaptive portrait](../output/playwright/live-controls/vdemo-390.png), [SAM dark](../output/playwright/live-controls/sam-390-dark.png), [Scrolled controls](../output/playwright/live-controls/vdemo-mobile-scroll.png) |
| Tablet docks | [Adaptive](../output/playwright/live-controls/vdemo-768.png), [SAM](../output/playwright/live-controls/sam-768.png) |

## Changed files

- `src/components/LensShell.astro`, `src/components/VoronoiMosaicDemo.astro`, and `src/components/SamMosaicDemo.astro` integrate the existing canvases, controls and update paths.
- `src/components/tutorial/ComputationTutorial.astro`, `src/styles/global.css`, and `src/styles/lens-tool.css` define and apply the interaction styles and responsive layout.
- `src/lib/live-adjustment.js` and `src/lib/lens-renderer.js` coordinate preview status, scheduling, stale replies and final capture.
- `src/lib/live-adjustment.test.js` and `src/lib/lens-renderer.test.js` verify the adjustment and worker lifecycle.
- `docs/INTERACTION_AND_LIVE_CONTROLS.md` records the implementation and validation.

Development preview is bound to all interfaces through the existing npm script. Astro reported [local preview](http://localhost:4380/) and [LAN preview](http://192.168.10.43:4380/).
