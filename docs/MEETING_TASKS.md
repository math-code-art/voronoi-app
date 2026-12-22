# Meeting task list

The running list of what our meetings asked for. Add new items after each meeting, move them
between sections as they progress, and link the PR when one lands. The bigger picture (v1 and v2)
lives in [ROADMAP.md](ROADMAP.md).

Status key: `todo` · `in progress` · `in review` · `done` · `paused`

## Next steps

From the meeting on 1 December 2026, plus what was still open from November. Lens items are Winxon's and
Tutorial items are Chenchen's unless the table says otherwise. A, B and C numbers are from November; D
numbers are new.

**Dates:** the co-organizer visits the Oceanside Museum of Art on **30 December**. The visit is mainly to see
the space and work out equipment. Showing a demo would be nice but is optional, and the team can join by Zoom.
There is no December meeting. The team messages in the week of 12 January to pick a time in the week of 19 or
26 January 2027.

**Priority:** the advisors called the Lloyd fix (D1) the most important change. They also said today's version is good
enough for the visit, so the release doesn't wait for D1 if it runs late.

**Release:** the first version is tagged **0.1.0**, the repo is opened, and GitHub Pages hosts it at
`math-code-art.github.io/voronoi-app/`. The group's own domain comes later. Freeze on 26 December and publish on 27 December, so Winxon can
email the address to Jiayin by **28 December**.

### Before the museum visit (30 December)

| # | Item | Status | Notes |
| --- | --- | --- | --- |
| B6 | **Version 0.1.0, public and online** | todo | Setup, script and museum questions are ready to test ([MUSEUM_DEMO.md](MUSEUM_DEMO.md)). MIT license chosen, sample photos are public domain. Before opening the repo, both authors must agree, because their commit emails become public |
| D1 | **Lloyd relaxation that follows the density** | merged, review still open | **Top priority.** Relax and Breathe now use the density-weighted center; Honeycomb stays even. Chenchen reviews the Tutorial text and math. See [the plan below](#d1-lloyd-relaxation-that-follows-the-density) |
| C1 | **New fonts, part one** | built, to test | Fraunces for titles and Atkinson Hyperlegible Next for reading, both served from our own site |
| B2 | **SAM on phones, first step** | tested on a phone | Phones load the model on the first selection. After a probable crash, a message offers *Try anyway*. Winxon tried it on a phone on 21 December: SAM still crashed, and the message appeared afterward, as planned. The lighter model below replaces the one that crashed |
| B1 | **Test on real phones, first check** | todo | One iPhone and one Android phone on the live address. Also check that the picture keeps moving during a slider drag |

D5, D4, D3 and D2 below join 0.1.0 if there's time, in that order.

### January 2027

| # | Item | Owner | Status | Notes |
| --- | --- | --- | --- | --- |
| D2 | **Switch the main picture: Mosaic, Original, Density** | Winxon | built, to test | Beside Show points on both tabs. On the SAM tab, Density colors only the selected object. Download always saves the mosaic |
| C6 | **Smoothing slider** | Winxon, Chenchen | todo | No longer optional. A Gaussian blur of the density, set by its standard deviation. Default 0, which is off. The density now spikes at edges and drops away suddenly. Build after D1, so the points and the relaxation use the same smoothed density |
| B2 | **Lighter SAM on phones** | Winxon | works on a phone, to merge | Moved up to 0.1.0. Phones run EdgeTAM, with a smaller runtime. The first try on Winxon's iPhone 13 Pro crashed after three selections, because the library's WebGPU runtime took gigabytes in Safari. With the plain one it holds up, even with fast repeated taps (21 December) |
| D3 | **Say what each button does** | Winxon | built, to test | Appears after 1 second of hover, or at once on keyboard focus. Touch screens show the same text as a list in More controls |
| D4 | **Move Download higher** | Winxon | built, to test | Now right under the picture. Phones open the share sheet, which needs the live HTTPS site to test |
| D5 | **Stronger lines in the light background** | Winxon, Chenchen | done | Winxon chose option A, `rgb(166, 212, 243)`, for now. A darker blue would need a change to the small gray text |
| D6 | **More natural Read Aloud voice** | Chenchen | waiting | An advisor mentioned an AI voice that sounds human, but the link never arrived. Ask on Slack. Check cost, license, privacy and whether it works offline before using it |
| D9 | **New default photo** | Winxon | waiting | Winxon is looking for one. It needs a clear subject on a plain background, and permission to publish it. Recheck the default weights with it |
| B1 | **Full phone tests** | Winxon, Chenchen | todo | iPhone and Android, Lens and Tutorial, both themes. Include SAM on an older iPhone, such as the iPhone 12 base model |
| C1 | **Fonts, part two** | Winxon, Chenchen | todo | More presence for Tutorial headings, and bold key words |
| C2 | **Tutorial progress bar** | Chenchen | todo | Make the line for completed steps slightly thicker |
| C3 | **Shorter Tutorial wording** | Chenchen | todo | Tighten paragraphs, and bold the important words |
| C4 | **Accessibility check with the department prompt** | Winxon, Chenchen | todo | Run the accessibility prompt shared on Slack over the site. Then try it with VoiceOver on a Mac and an iPhone. Chenchen's pass ([ACCESSIBILITY_AND_INTERACTION.md](ACCESSIBILITY_AND_INTERACTION.md)) wasn't tested with a real screen reader |
| C5 | **Color-blind check** | Winxon | todo | Keep UCLA blue and gold. Check every style, map and highlight for red–green pairs, using a color-blindness simulator |
| C7 | **Advisor math and text review** | Advisors | todo | Once the above lands, the advisors will read through the math and wording in detail |

### Later in 2027 (put off at the meeting)

| # | Item | Notes |
| --- | --- | --- |
| D7 | **Cleaner SAM selections** | Close small holes, drop tiny separate pieces, and cover the thin strip of photo that shows between two neighboring selections. All selected objects are already treated as one region; the strip is pixels that belong to neither selection |
| D8 | **Show each SAM selection** | A view of the separate selections. Raised, then judged possibly too complicated. Decide next year |

### Decided on 21 December

- D1 uses the paper's formula, weighting by `ρ`.
- Honeycomb stays even.
- The repo is opened with version 0.1.0 and hosted on GitHub Pages, then moves to the group's own domain.
- The code uses the MIT License. The sample photos are from Free Images, public domain or CC0.

**Still to confirm before opening the repo:** both authors agree that their commit emails become public.

### D1: Lloyd relaxation that follows the density

**Now:** `assignLabels` and `centroids` in `src/lib/voronoi/lloyd.js` average every pixel of a cell equally.

**Change:** weight each pixel `x` by a density `ρ(x)`, so a cell's new point is

`c = Σ ρ(x)·x ÷ Σ ρ(x)`, summed over the pixels of the cell.

This is equation 10 in the paper Jiayin shared, [VoroPlex](https://arxiv.org/abs/2611.33829), section 5.1. The paper
splits cells into triangles for its quadrature because its cells are polygons. Our cells are already sets of pixels and
our density has one value per pixel, so the pixel sum is itself the quadrature. No triangles are needed.

**Why `ρ`:** it's the standard formula the advisors asked for, and it keeps most of the effect. The paper notes that in 2D, weighting by `ρ` settles to a point density
proportional to `√ρ`, which is less adaptive than our first sampling (proportional to `ρ`). Weighting by `ρ²` settles close to the
original density instead.

A quick test on the hummingbird (500 points, weights 0.1 / 0.9, mean of 8 runs). The number is how many times more
crowded the points are on the bird than on the background. The density itself is 2.17.

| Weight in the center | At the start | After 1 step | After 10 | After 60 |
| --- | ---: | ---: | ---: | ---: |
| None (now) | 2.22 | 1.77 | 1.24 | 1.02 |
| `ρ` (the paper's formula) | 2.22 | 2.10 | 1.96 | 1.94 |
| `ρ²` | 2.22 | 2.32 | 2.49 | 2.62 |

The `√ρ` and `ρ²` rules hold for many points and smooth densities, so 500 points on sharp edges only roughly follow
them. Time per step was about the same for all three (9–10 ms on a Mac).

**Also needed:** Honeycomb keeps the plain center. SAM selections use the same weighted sum inside the
selection. The Tutorial's Settling step and its math say "average location", so Chenchen updates the text and accuracy
tests. Saved results made before the change must still open. Add tests: a constant density gives today's result, and a
two-sided density keeps more points on the dense side.

### Still open from earlier

| # | Area | Item | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Tutorial | **Simplify steps 1–2.** Fewer words, more pictures, larger text. Not discussed in November or on 1 December, so raise it in January | Chenchen | todo |
| 2 | Team | **Keep this list.** Update it after every meeting | Winxon | ongoing |
| 3 | Tutorial | **"Where's Voronoi?" gallery.** Honeycomb, Giraffe and Leaf in the Tutorial, each with a Voronoi map made by hand | Winxon | to discuss |
| 4 | Tutorial | **Explain the gallery in the Tutorial.** See [TUTORIAL_NATURE_NOTE.md](TUTORIAL_NATURE_NOTE.md) | Chenchen | todo |

## Paused (agreed but not started)

Pick these up in a later meeting. Do not start them without checking with the team first.

- **Explain the styles.** Delaunay for Low-poly; Lloyd relaxation for Honeycomb, possibly with a short animation.
- **Tutorial navigation polish.** Larger arrows, labels and headings; review the progress bar and back-to-top. The progress bar part is now C2.
- **Portrait and landscape images.** Lens layout that adapts to the photo's shape. Tall photos are now limited to 62% of the screen height.
- **Light/dark mode beyond the top bar.** Anything the top-bar toggle doesn't cover (for example, a dedicated dark palette for the mosaic presets).
- **Tour memory.** The tour remembers "already seen" in browser storage. Decide whether a cookie would suit better (for example, one that expires, or a kiosk reset between visitors), and whether either needs a notice for visitors.

## Lower-priority feedback

Small things raised in meetings or testing that nobody needs to do right now.

- Different point counts for each SAM selection. Raised on 1 December, then judged fine as it is, because the density already varies the points.
- Pressed gold buttons have a grey border instead of a gold one.
- The "Updating preview…" line is announced to screen readers on every slider drag (check in C4).
- Several docs mention screenshots in `output/playwright/`, a folder git ignores, so nobody else can open them.
- Rare sampler edge cases noted in `docs/TUTORIAL_IMAGE_GUIDED_PLACEMENT.md` (zero-chance prefix, Float32 plateaus, boundary rounding).
- Two unused components remain in `src/components/learn/` (`LloydIllustration`, `VoronoiProcessExplorer`).
- If the page is reloaded while scrolled down, the tour can open before the page scrolls back, so its first card points at a button hidden under the top bar. Starting the tour from the top works.
- Changes should go to `main` through a pull request (see CONTRIBUTING.md).

## Done

| Item | Meeting | PR |
| --- | --- | --- |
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
| Portal, centred Lens, More controls, shared button style, framed mosaic, background | November 2026 | math-code-art/voronoi-app#5, #6 |
| Sharper Tutorial photos (1024 px instead of 220 px) | November 2026 | math-code-art/voronoi-app#6 |
| Tutorial shows the visitor's own Lens points, drawn by the same code as "Show points" | November 2026 | math-code-art/voronoi-app#2 |
| Guided tour of the Lens, with photo tips; starts on the first visit only | November 2026 | math-code-art/voronoi-app#2 |
| Light/dark toggle in the top bar: System → Light → Dark | November 2026 | math-code-art/voronoi-app#2 |
| Shared Voronoi engine, Grow / Relax / Breathe motion | October 2026 | math-code-art/voronoi-app#1 |
| Style presets: Mosaic, Stained glass, Tiles, Low-poly, Honeycomb | October 2026 | math-code-art/voronoi-app#1 |
| SAM selects one object by default, with a multi-select toggle | October 2026 | math-code-art/voronoi-app#1 |
| Tutorial explains the visitor's own Lens result (replaces Learn) | October 2026 | pushed to `main` (3f37c27) |
