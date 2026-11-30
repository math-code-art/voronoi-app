# Tutorial mobile visualization controls

Implemented on `codex/interaction-live-controls`, alongside the existing Lens interaction work.

On phones, a visitor could scroll past the image to reach Light and Edges, point options, or a color comparison. Read Aloud and the math disclosure could sit between an image and the controls that changed it. The mobile sequence is now step title, process image, image toolbar, caption and view description, explanation and key idea, Read Aloud, then Explore the Math.

## Control inventory

The actual step list comes from the recorded run. This audit covers Adaptive Sampling and Selected Area, including Mosaic, Stained glass, Tiles, Low-poly, Honeycomb, Grow subsets, and recorded settling moves.

| Stage | Controls that change the process image |
| --- | --- |
| Image | None. Open this view enlarges the original. |
| Selection | None. The recorded mask or temporary region appears when this stage exists. |
| Light & edges | Light and Edges if the trace has two distinct measurements. |
| Chances | Reveal or Hide initial points and Replay reveal when the trace has a supported recorded point set. |
| Points | Your Lens points and Where they started when movement evidence is available. Show points on chances or Show points on image switches the backing map. Grow uses its recorded active point subset. |
| Settling | None. The recorded settling move is the visualization. |
| Regions | None. The actual nearest-point ownership is displayed. |
| Color | Style colors and Image colors when the trace supports the comparison. On mobile the comparison is available with Explore the Math closed. |
| Triangles | None. Low-poly displays its recorded connections and fill. |
| Selected effect | None. The applied region effect is shown with transparency. |
| Result | None. Open this view enlarges the recorded final output. |

Every stage offers enlargement once the canvas is available. Describe this view, caption and legend, the chances table, Read Aloud, and Explore the Math explain the image or offer separate reading content. The stepper and Previous/Next navigate the run. A failed render still offers the existing Retry action.

## Placement and sizing

Under 900px, the same control elements move directly beside the same process canvas. The toolbar sits beneath the image in portrait. On short landscape screens from 520px wide, the fitted image and wrapped controls sit side by side. The progress strip stays available in the document flow at that height, and Previous/Next remains sticky. There is no sticky or floating preview.

The preview fits the current frame’s aspect ratio and uses space left after the sticky navigation, measured toolbar, and bottom safe-area allowance. This handles landscape, square, portrait, very tall portrait, and the existing selected-region crop. The adjacent Open this view action opens the existing zoom dialog, including for tall or low-resolution frames. The preview stays in place when changing modes. The Points background control reserves room for both labels, and the Chances controls reserve the Replay position. During an asynchronous update, a small status badge can appear over the last painted image.

Read Aloud follows the primary copy and key idea on mobile. Its original element, keyboard controls and playback controller survive resizing. A color view explicitly selected on mobile remains active if the visitor resizes during narration. The mobile reading anchor prioritizes a visible image when changing stages. Expanded math retains its reading anchor and preference.

At desktop widths, the title, audio and controls are restored to their original positions. The two-column board, display sizing, stepper and progress placement follow the existing desktop styles. Before/after screenshots and measured element bounds at 1440×900 and 1920×1080 matched for the board, image, content, title, player, explanation, feature controls, math, progress and bottom navigation in both themes. The background artwork varies by session.

The existing renderer retains its latest-request protection and cache. There is one working process canvas plus the pre-existing on-demand zoom canvas. Layout changes reuse the existing resize observer and neither rerun the Lens computation nor add a scroll rendering loop. Source, feature maps, chances, points, regions and final pixels remain the recorded artifacts.

## Verification and screenshots

- The production build and all 400 tests in 29 files passed. Six new tests cover fitted geometry, desktop sizing independence, original control placement and restoration.
- Chromium tested both themes at 360×740, 390×844, 430×932, 568×320, 768×1024, 1024×768, 1440×900 and 1920×1080. At 390px, the toolbar also passed a 200% root text-size test. This is an equivalent font-size check in Chromium.
- The main Chromium run passed 1,046 assertions across 22 observations. The step and mode matrix used 12 deterministic real-engine traces across all five presets and conditional stages. Checks covered DOM order, one control instance, fitted bounds, 44px targets, exact trace fingerprints, changed canvas pixels, preserved position, touch, keyboard focus, enlargement, and continuity of the same player and active speech state across resizing. Playback used a controlled speech engine.
- A separate run made a real SAM model selection and passed five checks, including a 169×150 crop from a 512×341 output, simultaneous image and toolbar visibility at 360×740, Edges by touch, and restoration of the same frame, step and inspection after reload. Large selected regions, empty masks, and temporary regions were covered by the deterministic traces.
- Axe reported no violations in the checked mobile view and left contrast over complex backgrounds for manual review.
- Physical Safari, device gestures and assistive technology were outside this run. Safe-area spacing uses the existing CSS inset. Particularly short or enlarged layouts may need ordinary scrolling to reach captions and later reading content. Enlargement remains available for especially narrow artwork.

| State | Local capture |
| --- | --- |
| Phone Light and Edges | [Light](../output/playwright/tutorial-mobile-controls/features-390-light.png), [dark](../output/playwright/tutorial-mobile-controls/features-390-dark.png) |
| Short landscape | [568×320](../output/playwright/tutorial-mobile-controls/features-568-dark.png) |
| Tall image and Points controls | [Portrait](../output/playwright/tutorial-mobile-controls/points-360.png), [landscape](../output/playwright/tutorial-mobile-controls/points-568.png) |
| Real SAM crop | [Light and Edges on the model-selected area](../output/playwright/tutorial-mobile-controls/sam-real-selection.png) |
| Image controls and optional reading | [Recorded-point reveal](../output/playwright/tutorial-mobile-controls/sam-chances-reveal.png), [Color comparison](../output/playwright/tutorial-mobile-controls/sam-source-colors.png) |
| Desktop comparison | [1440px before](../output/playwright/tutorial-mobile-controls/desktop-1440-light.png), [1440px after](../output/playwright/tutorial-mobile-controls/after-desktop-1440-light.png), [1920px before](../output/playwright/tutorial-mobile-controls/desktop-1920-dark.png), [1920px after](../output/playwright/tutorial-mobile-controls/after-desktop-1920-dark.png) |
| Text enlargement | [200% root text size](../output/playwright/tutorial-mobile-controls/enlarged-text.png) |

Browser assertions, measurements, runner scripts and screenshots are in the ignored local folder `output/playwright/tutorial-mobile-controls/`.

## Files changed for this refinement

- `src/components/tutorial/ComputationTutorial.astro`
- `src/lib/trace/tutorial-client.js`
- `src/lib/trace/mobile-visual-layout.js`
- `src/lib/trace/mobile-visual-layout.test.js`
- `src/lib/trace/stage-layout.js`
- `src/lib/trace/reading-anchor.js`
- `docs/TUTORIAL_MOBILE_VISUAL_CONTROLS.md`

Astro is running with its existing LAN binding. [Local Tutorial](http://localhost:4380/tutorial/) · [LAN Tutorial](http://192.168.10.43:4380/tutorial/)
