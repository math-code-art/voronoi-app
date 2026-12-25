# Meeting task list

The running list of what our meetings asked for. Add new items after each meeting, move them
between sections as they progress, and link the PR when one lands. The bigger picture (v1 and v2)
lives in [ROADMAP.md](ROADMAP.md).

Status key: `todo` · `in progress` · `in review` · `done` · `paused`

## Next steps

From the meeting on 1 December 2026, plus what was still open from November. Lens items are Winxon's and
Tutorial items are Chenchen's unless the table says otherwise. A, B and C numbers are from November; D
numbers are new.

**Next meeting:** the team messages in the week of 12 January to pick a time in the week of 19 or 26 January 2027.

### Version 0.1.0

A first public version for the museum visit on 30 December. The steps are in [MUSEUM_DEMO.md](MUSEUM_DEMO.md).

| # | Item | Status | Notes |
| --- | --- | --- | --- |
| B6 | **Public and online** | in progress | Freeze on 26 December, publish on 27 December. GitHub Pages hosts it at `math-code-art.github.io/voronoi-app/`, and the group's own domain comes later |
| B1 | **First check on real phones** | todo | One iPhone and one Android phone on the live address. Also check that the picture keeps moving during a slider drag, and that Download opens the share sheet |

### January 2027

| # | Item | Owner | Status | Notes |
| --- | --- | --- | --- | --- |
| C6 | **Smoothing slider** | Winxon, Chenchen | todo | A Gaussian blur of the density, set by its standard deviation. Default 0, which is off. The density now spikes at edges and drops away suddenly. The points and the relaxation should use the same smoothed density |
| D6 | **More natural Read Aloud voice** | Chenchen | waiting | Look for a voice that sounds more human. Check cost, license, privacy and whether it works offline before using it |
| D9 | **New default photo** | Winxon | waiting | It needs a clear subject on a plain background, and permission to publish it. Recheck the default weights with it |
| B1 | **Full phone tests** | Winxon, Chenchen | todo | iPhone and Android, Lens and Tutorial, both themes. Include SAM on an older iPhone, such as the iPhone 12 base model |
| C1 | **Fonts, part two** | Winxon, Chenchen | todo | More presence for Tutorial headings, and bold key words |
| C2 | **Tutorial progress bar** | Chenchen | todo | Make the line for completed steps slightly thicker |
| C3 | **Shorter Tutorial wording** | Chenchen | todo | Tighten paragraphs, and bold the important words |
| C4 | **Accessibility check with the department prompt** | Winxon, Chenchen | todo | Run the department's accessibility prompt over the site. Then try it with VoiceOver on a Mac and an iPhone. The November pass ([ACCESSIBILITY_AND_INTERACTION.md](ACCESSIBILITY_AND_INTERACTION.md)) wasn't tested with a real screen reader |
| C5 | **Color-blind check** | Winxon | todo | Keep UCLA blue and gold. Check every style, map and highlight for red–green pairs, using a color-blindness simulator |
| C7 | **Advisor math and text review** | Advisors | todo | The advisors will read through the math and wording in detail |

### Later in 2027

| # | Item | Notes |
| --- | --- | --- |
| D7 | **Cleaner SAM selections** | Close small holes, drop tiny separate pieces, and cover the thin strip of photo that shows between two neighboring selections. All selected objects are already treated as one region; the strip is pixels that belong to neither selection |
| D8 | **Show each SAM selection** | A view of the separate selections. It may be too complicated. Decide in 2027 |

### Still open from earlier

| # | Area | Item | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Tutorial | **Simplify steps 1–2.** Fewer words, more pictures, larger text | Chenchen | todo |
| 2 | Tutorial | **"Where's Voronoi?" gallery.** Honeycomb, Giraffe and Leaf in the Tutorial, each with a Voronoi map made by hand | Winxon | to discuss |
| 3 | Tutorial | **Explain the gallery in the Tutorial.** Say how close each picture from nature is to a real Voronoi diagram | Chenchen | todo |

## Paused (agreed but not started)

Pick these up in a later meeting. Do not start them without checking with the team first.

- **Explain the styles.** Delaunay for Low-poly; Lloyd relaxation for Honeycomb, possibly with a short animation.
- **Tutorial navigation polish.** Larger arrows, labels and headings; review the progress bar and back-to-top. The progress bar part is now C2.
- **Portrait and landscape images.** Lens layout that adapts to the photo's shape. Tall photos are now limited to 62% of the screen height.
- **Light/dark mode beyond the top bar.** Anything the top-bar toggle doesn't cover (for example, a dedicated dark palette for the mosaic presets).
- **Tour memory.** The tour remembers "already seen" in browser storage. Decide whether a cookie would suit better (for example, one that expires, or a kiosk reset between visitors), and whether either needs a notice for visitors.

## Lower-priority feedback

Small things raised in meetings or testing that nobody needs to do right now.

- Different point counts for each SAM selection. Fine as it is for now, because the density already varies the points.
- Pressed gold buttons have a gray border instead of a gold one.
- The "Updating preview…" line is announced to screen readers on every slider drag (check in C4).
- The older Tutorial reports link to screenshots that aren't in the repository. Decide whether to keep those reports.
- Rare sampler edge cases noted in `docs/TUTORIAL_IMAGE_GUIDED_PLACEMENT.md` (zero-chance prefix, Float32 plateaus, boundary rounding).
- Two unused components remain in `src/components/learn/` (`LloydIllustration`, `VoronoiProcessExplorer`).
- If the page is reloaded while scrolled down, the tour can open before the page scrolls back, so its first card points at a button hidden under the top bar. Starting the tour from the top works.

## Done

| Item | Meeting | PR |
| --- | --- | --- |
| SAM works on phones: a lighter model and a message after a probable crash (B2). Holds up on an iPhone 13 Pro, even with fast repeated taps | December 2026 | math-code-art/voronoi-app#13, #14 |
| Relax and Breathe follow the density; Honeycomb stays even (D1). See [SYSTEM_CHANGES.md](SYSTEM_CHANGES.md#december-2026-relaxing-follows-the-picture) | December 2026 | math-code-art/voronoi-app#13 |
| Switch the main picture between Mosaic, Original and Density (D2) | December 2026 | math-code-art/voronoi-app#13 |
| A short explanation of each button (D3), and Download right under the picture (D4) | December 2026 | math-code-art/voronoi-app#13 |
| Clearer lines in the light background (D5) | December 2026 | math-code-art/voronoi-app#13 |
| New fonts, served from our own site (C1, part one) | December 2026 | math-code-art/voronoi-app#13 |
| MIT License, and a check that the site works under a path (B6, first part) | December 2026 | math-code-art/voronoi-app#13 |
| Points on the density map, and a 0–1 color bar (B4, B5) | December 2026 | math-code-art/voronoi-app#12 |
| Controls beside the picture on computers and below it on phones, updating live (B3), plus a fix for frames dropped on slow devices | December 2026 | 350f690, math-code-art/voronoi-app#11 |
| Tutorial button feedback, and picture controls placed under the picture on phones | December 2026 | 350f690 |
| Clearer adaptive defaults: brightness 0.1, edges 0.9 (A4) | December 2026 | math-code-art/voronoi-app#10 |
| Show points button under the mosaic (A3) | December 2026 | math-code-art/voronoi-app#9 |
| Privacy line in the Upload and Download tour cards (A2) | December 2026 | math-code-art/voronoi-app#8 |
| American English in visitor text (A1) | December 2026 | math-code-art/voronoi-app#7 |
| Background on the Tutorial too, with a light version | November 2026 | 0b1e682 |
| Measurement detail choice (440 px by default, 220 px lighter) for sharper density and edges | November 2026 | 08549fb |
| Accessibility pass: skip link, tab keys, slider labels, SAM keyboard selection, Read Aloud, motion setting (not yet tried with a real screen reader) | November 2026 | 41031c2 |
| Portal, centered Lens, More controls, shared button style, framed mosaic, background | November 2026 | math-code-art/voronoi-app#5, #6 |
| Sharper Tutorial photos (1024 px instead of 220 px) | November 2026 | math-code-art/voronoi-app#6 |
| Tutorial shows the visitor's own Lens points, drawn by the same code as "Show points" | November 2026 | math-code-art/voronoi-app#2 |
| Guided tour of the Lens, with photo tips; starts on the first visit only | November 2026 | math-code-art/voronoi-app#2 |
| Light/dark toggle in the top bar: System → Light → Dark | November 2026 | math-code-art/voronoi-app#2 |
| Shared Voronoi engine, Grow / Relax / Breathe motion | October 2026 | math-code-art/voronoi-app#1 |
| Style presets: Mosaic, Stained glass, Tiles, Low-poly, Honeycomb | October 2026 | math-code-art/voronoi-app#1 |
| SAM selects one object by default, with a multi-select toggle | October 2026 | math-code-art/voronoi-app#1 |
| Tutorial explains the visitor's own Lens result (replaces Learn) | October 2026 | pushed to `main` (3f37c27) |
