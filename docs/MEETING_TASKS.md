# Meeting task list

The running list of what our meetings asked for. Add new items after each meeting, move them
between sections as they progress, and link the PR when one lands. Design and implementation
detail for the current plan lives in [PLAN.md](PLAN.md).

Status key: `todo` · `in progress` · `in review` · `done` · `paused`

## Current plan (meeting, November 2026)

| # | Area | Item | Owner | Status | PR |
| --- | --- | --- | --- | --- | --- |
| 1 | Tutorial | **Learn shows what the Lens shows.** The image, points overlay and maps in the Tutorial come from the same Lens result the visitor made (the same image, the same points as "Show points"), not a generic point map. Check that the density/chances explanation still matches what they see. | Winxon + Chenchen | todo | |
| 2 | Lens | **Guided tour.** Short, dismissible pop-up notes that point at buttons and sections and walk a first-time visitor through the app. The Lens has a lot of buttons; the tour should make the order obvious. Include what kind of photo works well. Starts automatically on the first visit only; decide later whether to remember that with a cookie. | Winxon | todo | |
| 3 | Tutorial | **Simplify steps 1–2.** Fewer words, more pictures, larger text for "Start with your image" and "Find light and edges". **Next up:** starts once items 1, 2 and 5 are done. | Chenchen + Winxon | paused | |
| 4 | Team | **Keep this list.** Update this file after every meeting. | Winxon | done | |
| 5 | Site | **Light/dark mode toggle** in the top bar: System (default) → Light → Dark, with readable colours in both modes. | Winxon | todo | |

## Paused (agreed but not in the current plan)

Pick these up in a later meeting. Do not start them without checking with the team first.

- **Lens view cleanup.** Keep the in-between results (Original, Density field) out of the Lens and show them only in the Tutorial.
- **Explain the styles.** Delaunay for Low-poly; Lloyd relaxation for Honeycomb, possibly with a short animation.
- **Tutorial navigation polish.** Larger arrows, labels and headings; review the progress bar and back-to-top.
- **Portrait and landscape images.** Lens layout that adapts to the photo's shape.
- **Screen layouts.** Sliders beside the image on desktop; an overlay or bottom sheet on phones. Test phone, tablet and desktop browsers.
- **Fonts.** Check that fonts match across pages.
- **Light/dark mode beyond the top bar.** Anything the top-bar toggle doesn't cover (for example, a dedicated dark palette for the mosaic presets).

## Lower-priority feedback

Small things raised in meetings or testing that nobody needs to do right now.

- Relaxing (Relax, Breathe, Honeycomb) evens out cell sizes, so detailed areas lose their smaller cells. Decided November 2026: keep Relax and Breathe as they are for now; revisit later.
- Rare sampler edge cases noted in `docs/TUTORIAL_IMAGE_GUIDED_PLACEMENT.md` (zero-chance prefix, Float32 plateaus, boundary rounding).
- Two unused components remain in `src/components/learn/` (`LloydIllustration`, `VoronoiProcessExplorer`).
- Changes should go to `main` through a pull request (see CONTRIBUTING.md).

## Done

| Item | Meeting | PR |
| --- | --- | --- |
| Shared Voronoi engine, Grow / Relax / Breathe motion | October 2026 | math-code-art/voronoi-app#1 |
| Style presets: Mosaic, Stained glass, Tiles, Low-poly, Honeycomb | October 2026 | math-code-art/voronoi-app#1 |
| SAM selects one object by default, with a multi-select toggle | October 2026 | math-code-art/voronoi-app#1 |
| Tutorial explains the visitor's own Lens result (replaces Learn) | October 2026 | pushed to `main` (3f37c27) |
