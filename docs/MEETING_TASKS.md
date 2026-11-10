# Meeting task list

The running list of what our meetings asked for. Add new items after each meeting, move them
between sections as they progress, and link the PR when one lands. The bigger picture (v1 and v2)
lives in [ROADMAP.md](ROADMAP.md).

Status key: `todo` · `in progress` · `in review` · `done` · `paused`

## Current (November 2026)

| # | Area | Item | Owner | Status | PR |
| --- | --- | --- | --- | --- | --- |
| 1 | Tutorial | **Simplify steps 1–2.** Fewer words, more pictures, larger text for "Start with your image" and "Find light and edges". **Waiting for next week's meeting** before starting. Draft design (from the November plan): one short line per step; show Darkness and Edges side by side with a one-line label each, instead of a toggle; body text about 20 px, headings 28–32 px; longer explanations move into "Explore the math". The full draft is in git history (`docs/PLAN.md`, commit a664cc7). | Chenchen + Winxon | paused | |
| 2 | Team | **Keep this list.** Update this file after every meeting. | Winxon | ongoing | |
| 3 | Lens | **"Where's Voronoi?" gallery.** Honeycomb, Giraffe and Leaf photos replace the Original and Density panels. Still to do: mark each photo's real cells and add the Nature's cells style. Nature follows the math, but not perfectly, and the page says so. | Winxon | in progress | |
| 4 | Tutorial | **Explain the gallery in the Tutorial.** See [TUTORIAL_NATURE_NOTE.md](TUTORIAL_NATURE_NOTE.md). | Chenchen | todo | |

## Paused (agreed but not started)

Pick these up in a later meeting. Do not start them without checking with the team first.

- **Explain the styles.** Delaunay for Low-poly; Lloyd relaxation for Honeycomb, possibly with a short animation.
- **Tutorial navigation polish.** Larger arrows, labels and headings; review the progress bar and back-to-top.
- **Portrait and landscape images.** Lens layout that adapts to the photo's shape.
- **Screen layouts.** Sliders beside the image on desktop; an overlay or bottom sheet on phones. Test phone, tablet and desktop browsers.
- **Fonts.** Check that fonts match across pages.
- **Light/dark mode beyond the top bar.** Anything the top-bar toggle doesn't cover (for example, a dedicated dark palette for the mosaic presets).
- **Tour memory.** The tour remembers "already seen" in browser storage. Decide whether a cookie would suit better (for example, one that expires, or a kiosk reset between visitors), and whether either needs a notice for visitors.

## Lower-priority feedback

Small things raised in meetings or testing that nobody needs to do right now.

- Relaxing (Relax, Breathe, Honeycomb) evens out cell sizes, so detailed areas lose their smaller cells. Decided November 2026: keep Relax and Breathe as they are for now; revisit later.
- Rare sampler edge cases noted in `docs/TUTORIAL_IMAGE_GUIDED_PLACEMENT.md` (zero-chance prefix, Float32 plateaus, boundary rounding).
- Two unused components remain in `src/components/learn/` (`LloydIllustration`, `VoronoiProcessExplorer`).
- If the page is reloaded while scrolled down, the tour can open before the page scrolls back, so its first card points at a button hidden under the top bar. Starting the tour from the top works.
- Changes should go to `main` through a pull request (see CONTRIBUTING.md).

## Done

| Item | Meeting | PR |
| --- | --- | --- |
| Tutorial shows the visitor's own Lens points, drawn by the same code as "Show points" | November 2026 | math-code-art/voronoi-app#2 |
| Guided tour of the Lens, with photo tips; starts on the first visit only | November 2026 | math-code-art/voronoi-app#2 |
| Light/dark toggle in the top bar: System → Light → Dark | November 2026 | math-code-art/voronoi-app#2 |
| Shared Voronoi engine, Grow / Relax / Breathe motion | October 2026 | math-code-art/voronoi-app#1 |
| Style presets: Mosaic, Stained glass, Tiles, Low-poly, Honeycomb | October 2026 | math-code-art/voronoi-app#1 |
| SAM selects one object by default, with a multi-select toggle | October 2026 | math-code-art/voronoi-app#1 |
| Tutorial explains the visitor's own Lens result (replaces Learn) | October 2026 | pushed to `main` (3f37c27) |
