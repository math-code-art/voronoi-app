# System changes

A running record of improvements to systems that already existed: what each one did before, what
changed, and what the change achieved. Add a new entry at the top whenever an older system is
reworked. Measure the old and new versions with the same test on the same machine, and say what
wasn't measured.

---

## December 2026: A lighter SAM for phones

Item B2, second step.

### Before

Every device ran SlimSAM. Without WebGPU, which phones don't get over plain HTTP, it used the 8-bit version. That download is only 14 MB, but the image encoder grew to 1,628 MB of memory while it read a photo. An iPhone 13 Pro crashed.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Phones, tablets, and browsers without WebGPU | SlimSAM, 8-bit or WebGPU | EdgeTAM, a SAM 2 model made for phones, in half precision on the processor (`sam-models.js`) |
| Computers with WebGPU | SlimSAM | The same |
| Choosing between the model's outlines | Best score | EdgeTAM only: best score, skipping outlines under 0.5% of the photo when there is a larger one |
| First two sample photos | About 4460 px, 3.2 MB together | 2048 px, 0.6 MB together |
| Changing the photo after the page was in the background | On phones, a circle until the next tap | The model loads again by itself, with no new download |
| Runtime on those devices | The build with WebGPU, 27 MB | The plain build, 14 MB |
| Crash warning | Could appear by mistake after a quick refresh while the model was loading | Checks again whether the note is still there |
| Loading percentage | Per file, so it jumped back | For the whole model, so it only goes up |

EdgeTAM always runs on the processor, even where a phone offers WebGPU, so a test over local Wi-Fi runs the same version as the live site.

### Results

Measured in Chrome on an Apple M4, one thread, on the hummingbird photo.

| | SlimSAM 8-bit | EdgeTAM |
| --- | ---: | ---: |
| Download | 14 MB | 21 MB |
| Memory after reading a photo | 1,628 MB | 207–215 MB |
| Time to read a photo | 6.9 s | 1.9 s |

Reading eight photos in a row kept EdgeTAM at 215 MB. Turning off SlimSAM's memory settings didn't help it (1,638 MB).

Outlines from 24 taps spread over the bird, compared with `bird-mask.json`:

| | Mean overlap | Whole bird found (overlap above 0.7) |
| --- | ---: | ---: |
| SlimSAM with WebGPU (computers) | 0.886 | 22 of 24 |
| EdgeTAM, best score | 0.852 | 22 of 24 |
| EdgeTAM, skipping scraps | 0.893 | 23 of 24 |

That mask was itself made with SlimSAM, and the 0.5% limit was chosen on these same photos, so treat the scores as close rather than as a win.

**The first try still crashed.** On Winxon's iPhone 13 Pro (21 December) it selected three objects, then the page restarted. The table above is the model's own memory in Chrome, and it missed the real problem. The library downloads a 27 MB runtime with WebGPU support even when the model runs on the processor, and Safari's engine used gigabytes just compiling it. Phones now get the plain 14 MB build of the same version (`plainRuntime`).

Measured in Safari's engine on a Mac (WebKit, macOS 26), as the memory of the whole page:

| | WebGPU runtime | Plain runtime |
| --- | ---: | ---: |
| Before the first tap | 211 MB | 252 MB |
| After one selection | 2,217 MB | 667 MB |
| After six selections | 4,822 MB, still growing | about 630 MB, steady |
| Model alone, after loading | 990 MB | 339 MB |
| Time to read a photo, model alone | 4.7 s | 1.9 s |
| Runtime download, compressed | 5.5 MB | 2.7 MB |

With the plain runtime, the page stayed between 580 and 670 MB through nine selections and three photos. Two rounds of trips to the Tutorial and back didn't raise it.

**Confirmed on the same iPhone 13 Pro** (21 December), including fast repeated taps.

### Not measured

Older phones, such as the iPhone 12 base model, and any Android phone. Memory on the iPhone itself. SlimSAM with WebGPU in Safari on a computer, which still needs the larger runtime. On a computer that lists WebGPU but can't start it, the light model takes over; that check ran in a test, not on such a computer.

---

## December 2026: Picture switch, button explanations and Download

Items D2, D3 and D4.

### Before

- The original photo and the density map were small pictures inside More controls, on the Adaptive tab only, so visitors couldn't watch the density change in the main picture while moving a slider.
- Only the style buttons explained themselves on hover, and not from the keyboard.
- Download was at the bottom of the tool, below the styles.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Original and density | Two small pictures in More controls | A Mosaic / Original / Density switch under the main picture, on both tabs (`picture-view.js`) |
| Density on the SAM tab | None | Colors the selected object and leaves the photo around it |
| Button explanations | Browser `title` on styles | One text per button (`button-hints.js`): on hover after 1 second, on keyboard focus at once, as a list on touch screens, and as a description for screen readers |
| Download | Bottom of the tool | Beside Show points |
| Saving | A data URL in a link | A file. Phones that can share files open the share sheet instead |

The switch draws on its own canvas. The mosaic canvas, which the Tutorial captures and Download saves, is never touched. Choosing a style or a new photo goes back to Mosaic, and so does selecting an object while Original is showing.

### Results

- The mosaic's pixels were identical in all three views, and Download saved the 2048 px mosaic while Density was showing.
- Checked on both tabs, in light and dark, at 320 px, 375 px and desktop width, with a restored result, the tour, and the Tutorial and back.

### Not measured

The share sheet on a real phone (it only works over HTTPS), and how fast Density redraws on a phone.

---

## December 2026: Relaxing follows the picture

Item D1. The advisors asked for the standard density-weighted Lloyd step (equation 10 of [VoroPlex](https://arxiv.org/abs/2611.33829)).

### Before

Relax and Breathe moved each point to the plain average of its cell. Every step spread the points more evenly, so the subject faded into the background.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Cell center (`lloyd.js`) | `Σx / m` | `Σρx / Σρ`, using the same density as the first sampling |
| Honeycomb | Evens out | Still evens out, set by `relax: 'even'` on its style |
| Saved results | No record of the method | Each move records `density` or `even`. A move without a record is `even`, so old results keep their correct explanation |
| Tutorial | Said the average was not weighted | Explains the method that was used, on screen and in Read Aloud |

### Results

Points on the bird compared with the background, by area. Mean of 5 runs, 60 steps:

| Style | Start | Old | New |
| --- | ---: | ---: | ---: |
| Mosaic | 2.28 | 1.02 | 1.90 |
| Stained glass | 2.30 | 0.90 | 1.92 |
| Tiles | 1.56 | 0.89 | 1.53 |
| Low-poly | 5.09 | 0.87 | 4.41 |
| Honeycomb | 1.36 | 0.97 | 0.97 |

Reproduce with `node docs/qa/adaptive/measure.mjs --relaxed`. On the paper's own two-peak density, counts near the peaks come within 14% of the predicted `√ρ` after 200 steps. After 60 steps they are still up to 27% above it, because the points are still moving.

### Not measured

Phones, and how long Breathe takes in real time. Most full-photo runs stop at or near the 60-step limit.

---

## December 2026: SAM asks before it risks a crash

Item B2, first step.

### Before

The model loaded as soon as the SAM tab opened. On phones the browser could run out of memory and reload, with no explanation, and do the same again on the next visit. When the model failed normally, visitors read "Model unavailable — using placeholder".

### What changed

`sam-guard.js` leaves a small note in browser storage while the model works. If the note is still there on the next visit, the last try probably crashed, so the model waits for *Try anyway*. Phones load the model on the first selection and show the download size first. Failure messages use plain words and say what still works. Computers load it as before.

### Results

Checked in a desktop browser imitating a phone, with a simulated crash.

On a real phone (21 December), SAM still crashed, and the message appeared on the next visit as planned.

### Not measured

Which phones can run it. The model is unchanged, so it can still crash once.

---

## December 2026: New fonts, self-hosted

Item C1, part one. Chosen from `docs/qa/typography/specimen.html` (option A).

### Before

Titles used DM Serif Display and reading text used DM Sans, both loaded from Google Fonts. Without internet, or on slow museum Wi-Fi, text fell back to system fonts or appeared late. The thin strokes of the title faded under its gradient.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Titles (portal and Lens) | DM Serif Display 400 | Fraunces 600 |
| Reading text | DM Sans | Atkinson Hyperlegible Next, designed so letters like I, l and 1 can't be confused |
| Headings and numbers | IBM Plex Mono | Unchanged |
| Where fonts come from | Google Fonts, at page load | Bundled with the site |

### Results

The site makes no requests to Google. The Lens loads about 116 KB of fonts, compared with about 102 KB before.

### Not measured

Load time on museum Wi-Fi, and reading at a distance on the exhibit screen.

---

## December 2026: Live slider frames on slower devices

Branch: `fix/live-drag-frames`. Found while reviewing `350f690` (live Lens controls).

### Before

`350f690` made two checks reject any live frame the slider had moved past. `invalidateLive()` raised the frame epoch on every slider input, and `draw(live, { latestOnly: true })` required each live result to match the newest request. Every input therefore threw away the frame the worker was still painting. If the worker takes longer than one input interval (about 14 ms), no frame ever survives, and the picture stands still until the drag stops.

### What changed

| Part | Old | New |
| --- | --- | --- |
| `invalidateLive()` | Discards the in-flight live frame, queued work and the sharp copy | Discards queued work and the sharp copy; the in-flight live frame is kept |
| Live result check | Must match the newest request (`latestOnly`) | Shown unless a synchronous paint has happened since |
| `draw()` option `latestOnly` | Used by both Lens tabs | Removed |

The 250 ms settle paint is unchanged, so the frame left on screen after a drag still matches the sliders exactly. The "Updating preview…" status and the rest of `live-adjustment.js` are unchanged.

### Results

The real scheduler and `live-adjustment.js` driven with a fake worker: frames shown during a 2 s drag, with an input every 16 ms.

| Worker time per frame | Before `350f690` | `350f690` | This fix |
| ---: | ---: | ---: | ---: |
| 5 ms | 125 | 125 | 125 |
| 10 ms | 125 | 125 | 125 |
| 20 ms | 102 | 0 | 100 |
| 40 ms | 51 | 0 | 51 |
| 80 ms | 26 | 0 | 26 |

On this Mac the real worker takes a median of about 6 ms at 512 × 341 with 500 points. 401 tests pass, including three rewritten renderer tests: the in-flight frame is shown, queued work is dropped on input, and a frame painted before a synchronous paint is never shown. The build is clean.

### Not measured

Frame rates on a real phone. That belongs to B1 phone testing.

---

## November 2026: Clearer adaptive sampling in every style

Branch: `feature/adaptive-defaults`. From the November meeting: on the default photo, the points didn't visibly favor the hummingbird.

### Before

The Mosaic style started at brightness weight 0.6 and edge weight 0.4. Density is `w_b × (1 − brightness) + w_e × edges`. The photo's background is a mid-tone green, so the brightness term is moderate everywhere, while edge values are tiny except on detail. Brightness therefore set the pattern, and it follows the dark top of the photo more than the bird.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Mosaic weights (brightness / edges) | 0.6 / 0.4 | 0.1 / 0.9 |
| Stained glass | 0.5 / 0.5 | 0.1 / 0.9 |
| Tiles | 0.6 / 0.4 | 0.2 / 0.8, because very small tiles vanish under the 2 px grout |
| Low-poly | 0.4 / 0.6 | 0 / 1, big triangles in plain areas and fine facets on detail |
| Honeycomb | 0.3 / 0.2 | Unchanged. Breathe evens every cell out, so weights make no lasting difference |
| Slider starting values, both tabs | 0.60 and 0.40 | 0.10 and 0.90 |
| Measuring script | None | `docs/qa/adaptive/measure.mjs`, with a real SAM outline of the bird |

The density formula and the engine are unchanged.

### Results

Points per pixel on the bird ÷ points per pixel on the background, for the default photo at the 440 px working grid. 1.00 means no adaptation. Exact values come from the density; the sampled column is the mean of 12 seeded runs with 500 points. Only the ratio of the two weights matters, so these numbers apply to every style.

| Weights (brightness / edges) | Exact | Sampled |
| --- | ---: | ---: |
| 0.6 / 0.4 (old) | 1.27 | 1.31 |
| 0.2 / 0.8 | 1.69 | 1.68 |
| **0.1 / 0.9 (new)** | **2.17** | **2.07** |
| 0 / 1 | 5.25 | 5.18 |

For Mosaic, 0 / 1 is the most adaptive by number, but it leaves very large cells on the background and on the bird's smooth body. For Low-poly that is the look the style is after, so Low-poly uses it. The flowers aren't in the bird outline, so these numbers understate how much the new default favors them.

### Not measured

- Other photos, including uploads.

Honeycomb, after 30 relaxation steps, stays between 0.8 and 1.5 at every weight setting, which is noise around 1. Each style was also compared by eye, with `measure.mjs --preset <style> --png`.

---

## November 2026: Sharper Tutorial pictures

Not yet merged. To be reviewed with Chenchen before merging.

### Before

Every step that showed the photo used the 220 px grid the calculations run on, stretched to 512 px. The maps showed that grid as hard blocks.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Photo in Image, Points, Regions and Selection | 220 px grid, stretched | The real photo, reloaded at 1024 px on its long side |
| Picture drawn for those steps | 512 px | 1024 px, shown at the same size |
| Light & edges and Chances maps | Hard blocks | Smooth enlargement of the same 220 px values |
| Default photo | Not stored with a saved result | Stored like the SAM samples, so the Tutorial can reload it |

The calculations, the saved numbers and the 220 px grid are unchanged. The sharper drawing is in `sharp-view.js` and `display-photo.js`. Without a usable photo, or when the photo is no bigger than the mosaic, the step falls back to the recorded picture.

### Results

Measured in Chrome on the Apple M4 with the default photo, on a 2× screen.

| Measure | Old | New |
| --- | ---: | ---: |
| Pixels drawn for step 1 | 512 × 342 | 1024 × 684 |
| Pixels of real detail behind step 1 | 220 × 147 | 1024 × 684 |
| Average colour change between neighbouring pixels (higher is sharper) | 2.80 | 5.51 |
| Extra saved data per result | none | The default photo's file, 119 KB. Uploads were already stored |

The old figure for neighbouring pixels comes from reducing the new picture to 220 px and enlarging it again.

### Not measured

- Real phones and kiosk hardware.
- Closer views of a small selection are improved, but still soft where one working-grid pixel covers many screen pixels.

---

## November 2026: Lens layout, frame and living background

Branch: `UI_Update`.

| Part | Old | New |
| --- | --- | --- |
| Lens background, dark theme | Plain page colour | Moving Voronoi tessellation at the portal's cell size and speed, in very dark blues, with one cell in five outlined in gold. The light theme stays plain |
| Tool width | 548 px | 640 px on tablets, 760 px on desktops, 1000 px from 1600 px wide |
| Mosaic | Set into the panel | On a neutral mat with a thin line and a soft shadow, the same in both themes |
| Tall pictures | As tall as their width allowed | At most 62% of the screen height |
| Download | Next to Upload | At the end of the tool |
| Page structure of the two tabs | Written twice | Shared `LensShell`, `Stage` and `PhotoRail` components |

### Results

Measured in Chrome on the Apple M4.

| Measure | Old | New |
| --- | ---: | ---: |
| Mosaic width at a 1024 × 768 window | 507 px | 686 px |
| Height of a tall 2:3 photo at that window | about 760 px | 476 px (62%) |
| Background's script time per frame, 1920 × 1080 at 2× pixels | none | median 0.5 ms, 95th percentile 1 ms |
| Background frames painted while the portal is up, and on the Tutorial | none | 1, then 0 |

Text on every background cell passes WCAG AA (4.5:1), checked by a unit test. A light yellow version was built and then removed at Winxon's request.

### Not measured

- The time the graphics chip spends drawing the background, which script timing doesn't include.
- Frame rate with the background and Breathe running together. The test browser's pane was throttled.
- Real phones and kiosk hardware.

---

## November 2026: Shared look for the Lens

Branch: `UI_Update`. Covers the Lens, the tour, the top bar, the footer and the portal's button. The Tutorial's own content is unchanged until Phase 7.

| Part | Old | New |
| --- | --- | --- |
| Buttons | Several hand-written styles | One shared style: primary, secondary, quiet |
| Which button leads | Upload and Download equally loud | Download is the one primary button. Upload is secondary |
| Control font | Monospace | DM Sans. Monospace is kept for numbers and symbols |
| Current page in the top bar | Gold fill | Thin blue underline, so gold means "selected" in the tool |
| "?" on Take the tour | Gold | Blue |
| Spacing, type sizes, corner shapes | Set one by one | Shared values in `global.css` |
| Dot-grid background on the Lens | Shown | Removed. Kept on the Tutorial |
| Stylesheet for the tool | Copied in both tabs | One file, `lens-tool.css` |

### Results

Measured in Chrome with the Adaptive tab's More controls open, at a 1024 px wide window.

| Measure | Old | New |
| --- | ---: | ---: |
| Shortest style chip | 34 px | 44 px |
| Shortest motion button | about 30 px | 44 px |
| Visible controls under 44 px tall | Most of them | 0 |
| Smallest text a visitor has to read | 10.6 px | 14 px |

All 18 text and background colour pairs checked pass WCAG AA (4.5:1) in both themes. The lowest is 4.70:1, blue text on the light panel.

### Not measured

- Real phones and kiosk hardware.
- Contrast of button outlines against the page. The button labels carry the meaning.

---

## November 2026: One default photo on the Adaptive tab

Branch: `UI_Update`.

| Part | Old | New |
| --- | --- | --- |
| Opening picture | Honeycomb photo | One default photo (`sam_sample2.jpg`) |
| "Where's Voronoi?" photos | Three choices under the mosaic | Removed from the Lens. Expected to move to the Tutorial |
| Guided tour, first card | Points at the photos | Points at Upload |
| Original and Density map | Removed from the Lens | Back behind a button in More controls on the Adaptive tab. Painted only while showing |

Controls showing on arrival went from 11 to 8. Earlier saved results made from the nature photos still restore.

---

## November 2026: Lens centring and fewer visible controls

Branch: `UI_Update`.

### Before

- The tool was a 548 px block against the left of an 820 px column.
- The photos stood in a column to the left of the mosaic.
- Grow, Relax, Breathe, Resample, Show points and an explanation sat in the open, below the Advanced dropdown.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Tabs, tour button, tool, upload row, styles, footer | Left-aligned | On the page's centre line |
| Photos and samples | Column beside the mosaic | Row beneath it |
| Dropdown name | Advanced: sampling parameters | More controls |
| Motion buttons, Show points, explanation | Always showing | Inside the dropdown, above the sliders |
| Note about the method at the bottom of the page | Always showing | Inside the dropdown, at the end |
| SAM's Select multiple | In the motion row | Next to Clear selection, still always showing |
| SAM caption | Click the image to segment | Tap an object to turn it into a mosaic |
| Guided tour, Adaptive tab | 6 cards | 5 cards. "Bring it to life" and "Fine-tune" merged |

Element IDs did not change, so saved results and the Tutorial's capture still find their controls.

### Results

Measured in Chrome at a 1024 px wide window, from before and after screenshots of the Adaptive tab.

| Measure | Old | New |
| --- | ---: | ---: |
| Mosaic's distance from the page's centre line | 34 px | 0 px |
| Tool's distance from the page's centre line | 112 px | 0 px |
| Mosaic width on screen | 350 px | 507 px |
| Controls showing before opening anything | 16 | 11 |

### Not measured

- Real phones and kiosk hardware.
- Whether visitors still find the motion controls now that they are inside the dropdown.

---

## November 2026: Arriving at the Lens

Branch: `feature/nature-gallery`.

### Before

- Visitors landed directly on the Lens page, under a title and two paragraphs.
- The first mosaic started growing as soon as the photo loaded, and the tour opened 0.5 s after the page did.

### What changed

| Part | Old | New |
| --- | --- | --- |
| First screen | The Lens page | The portal, once per tab that starts on the Lens |
| Lens title | Page heading | Large serif word in the theme's blue-to-gold gradient, centred |
| Two paragraphs under the title | Shown | Removed |
| Link to the Tutorial in the paragraph | Present | Removed. The top bar and the last tour card remain |
| First Grow | When the photo loads | When Start is pressed, or as before if the portal isn't showing |
| Guided tour | 0.5 s after page load | 1.8 s after the portal has gone, once the mosaic has grown; 0.5 s if there's no portal |

### Results

- The finished mosaic showed 494 colours behind the portal, and 15 shortly after Start, which confirms the Grow waits for Start.
- In Chrome on the Apple M4, frames took a median of 16.7 ms (60 frames a second) over the 6 s around pressing Start.

### Not measured

- Real phones and kiosk hardware.
- Page load time before and after the portal.

---

## November 2026: Adaptive Lens left column

Branch: `feature/nature-gallery`.

### Before

- The left column showed two working panels: **Original** and **Density field**.
- The Lens opened on a drawn placeholder image, with a **Use sample** button to return to it.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Left column | Original and Density field panels | "Where's Voronoi?": Honeycomb, Giraffe and Leaf photos, in the same layout as the SAM tab's Samples |
| Opening image | Drawn placeholder | Honeycomb photo |
| Use sample button | Present | Removed. The photos do this job |
| In-between results | On the Lens and in the Tutorial | Only in the Tutorial |
| Guided tour, first card | Points at Upload and Use sample | Points at the photos and mentions Upload |

Earlier saved results made with the drawn placeholder still restore.

### Results

- Controls and panels on the Adaptive tab: **3 removed** (two panels, one button), **3 added** (the photos).
- The density heatmap is no longer painted on every slider change. The speed effect wasn't measured.

---

## November 2026: Mosaic painting

Branch: `feature/mosaic-worker`.

### Before

- All mosaic work ran on the page's main thread, the same thread that handles taps and sliders.
- Every frame, `renderMosaic` searched for the nearest point **separately for every output pixel**.
- The mosaic was always 512 px on its long side, on screen and in downloads.

### What changed

| Part | Old | New |
| --- | --- | --- |
| Nearest-point search (`voronoi/render.js`) | One search per pixel | `fillLabels` checks the corners of a pixel block. Voronoi cells are convex, so if all four corners share a point, the whole block does too. Only blocks crossing a cell border are split. |
| Where moving frames are painted (Grow, Relax, Breathe, slider drags) | Page main thread | A background worker (`workers/mosaic.worker.js`), at 512 px. If a device falls behind, only the newest waiting frame is kept. |
| Where a settled frame is painted | Page main thread | Still the main thread at 512 px. This is the frame the Tutorial captures. |
| Sharpness when the image stops changing | 512 px | The worker paints one 2048 px copy for display and download. |
| If a worker can't start | Not applicable | The page paints every frame itself, at 512 px, as it did before. |

The search change gives the same result as searching every pixel. Tests check this at sizes from 64
to 1024 px. The engine's state stays on the page, so the Tutorial still reads it directly.

### Results

Time to paint one frame, in milliseconds. Lower is better. Both versions ran in the same test: same
random points, a 220 px working grid, the median of 15 runs. Machine: Apple M4, 16 GB, Node 24.

**500 points (the Lens default)**

| Size | Style | Old | New | Faster by |
| --- | --- | ---: | ---: | ---: |
| 512 px | Mosaic | 11.4 | 7.4 | 1.5× |
| 512 px | Stained glass | 12.6 | 8.5 | 1.5× |
| 512 px | Tiles | 13.3 | 9.2 | 1.4× |
| 512 px | Low-poly | 15.4 | 11.4 | 1.4× |
| 512 px | Honeycomb | 12.6 | 8.5 | 1.5× |
| 1024 px | Mosaic | 42.7 | 17.9 | 2.4× |
| 1024 px | Stained glass | 50.1 | 25.1 | 2.0× |
| 1024 px | Tiles | 55.6 | 30.3 | 1.8× |
| 1024 px | Low-poly | 56.2 | 31.3 | 1.8× |
| 1024 px | Honeycomb | 50.2 | 25.1 | 2.0× |
| 2048 px | Mosaic | 165.9 | 46.4 | 3.6× |
| 2048 px | Stained glass | 218.9 | 98.1 | 2.2× |
| 2048 px | Tiles | 264.1 | 143.4 | 1.8× |
| 2048 px | Low-poly | 214.7 | 95.1 | 2.3× |
| 2048 px | Honeycomb | 218.8 | 98.1 | 2.2× |

**Other point counts (Mosaic style)**

| Points | Size | Old | New | Faster by |
| ---: | --- | ---: | ---: | ---: |
| 300 | 512 px | 10.4 | 5.8 | 1.8× |
| 300 | 1024 px | 40.0 | 14.7 | 2.7× |
| 300 | 2048 px | 158.2 | 40.0 | 4.0× |
| 1200 | 512 px | 12.6 | 10.7 | 1.2× |
| 1200 | 1024 px | 45.2 | 25.8 | 1.7× |
| 1200 | 2048 px | 170.2 | 63.2 | 2.7× |

The gain is largest at high resolution with fewer points, because more blocks then sit entirely
inside one cell. Stained glass, Tiles and Honeycomb gain less because drawing cell borders was not
changed.

**In Chrome, inside the worker** (new version, 500 points, including handing the finished image back):

| Size | Mosaic | Stained glass | Tiles | Low-poly | Honeycomb |
| --- | ---: | ---: | ---: | ---: | ---: |
| 512 px | 7.7 | 8.8 | 9.4 | 9.9 | 8.9 |
| 1024 px | 18.7 | 25.9 | 31.2 | 24.7 | 26.1 |
| 2048 px | 48.3 | 100.5 | 146.6 | 68.0 | 101.2 |

**Live motion in Chrome** (new version, Honeycomb's Breathe animation, 300 points, 512 px):

- The worker delivered about 58 frames a second. The goal is at least 24, the projector's refresh rate.
- The page itself held 60 frames a second, and its longest pause was 40 ms.

### Other options measured or considered

- **C++ run natively, same per-pixel method:** 14.8 ms at 1024 px and 57.9 ms at 2048 px, on a similar test
  (Mosaic style, 500 points). That is about 2.8× faster than the old JavaScript. The new JavaScript
  (17.9 and 46.4 ms) is about equal at 1024 px and faster at 2048 px, so no C++ port was made.
- **C++ compiled to WebAssembly:** not measured, because no WebAssembly compiler was installed.
  Browsers can only run C++ in this form.
- **WebGL:** not measured. It's on the [Roadmap](ROADMAP.md) as the step before Live mirror.

### Not measured

- Museum, kiosk or phone hardware. All numbers above are from one Apple M4 laptop.
- Live motion with the old version in Chrome, so there is no before/after frame-rate comparison.
