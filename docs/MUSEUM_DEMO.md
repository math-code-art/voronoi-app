# Museum demo and release: VoroLens 0.1.0

For the museum visit on **December 30, 2026**.

| Date | What happens |
| --- | --- |
| December 26 | Freeze. Only fixes for broken things after this |
| December 27 | Publish |
| By December 28 | Winxon emails the address to the co-organizer |
| December 30 | Museum visit |

**Address (not live yet):** `https://math-code-art.github.io/voronoi-app/`

---

## Before the visit

Use a laptop with a recent version of Chrome, on power.

1. Open the address in a new private window, so no old result shows.
2. Press Start, skip the tour, and open the **Segment Anything (SAM)** tab. Skip its tour too. Wait
   until the loading message goes away. The first time, this downloads about 45 MB.
3. Tap the hummingbird (third sample) once to check that selecting works.
4. At the bottom of the page, choose **Saved data**, then **Clear saved results on this device**.
5. Open the address in a **new tab of the same private window**, then close the old tab. The opening
   screen shows again, and the model doesn't need to download again.
6. Leave that tab on the opening screen.

Do this again at the museum if the window was closed, because a private window forgets everything.

---

## Three-minute script

| Time | Do | Say |
| --- | --- | --- |
| 0:00 | Show the opening screen for a few seconds. Press **Start** | "This is a Voronoi pattern. Each cell is the area closest to one point. You see it on giraffes, leaves and honeycomb." |
| 0:20 | Let the mosaic grow. Skip the tour if it opens | "The computer placed 500 points on this photo. There are more where there's more detail, so the bird gets smaller cells." |
| 0:45 | Choose **Stained glass**, then **Low-poly** | "It's the same idea each time, drawn in a different way." |
| 1:05 | Go back to **Mosaic**. Open **More controls** and press **Relax ×1** three times | "Each press moves every point toward the center of its cell. Detailed areas pull harder, so the bird keeps its small cells." |
| 1:25 | Choose **Density** under the picture and drag **Edge weight** down, then up. Go back to **Mosaic** | "This map shows where the computer wants more points. Gold gets more, pale blue gets fewer." |
| 1:50 | Open **Segment Anything (SAM)**. Choose the third sample and tap the hummingbird | "Now only the bird becomes a mosaic. The picture never leaves this laptop." |
| 2:20 | Open **Tutorial**. Press **Next** two or three times | "This shows how the mosaic you just made was built, one step at a time." |
| 2:50 | Return to the Lens | "This is an early version. We'd like to hear what would work in your space." |

If time is short, leave out the sliders. If someone wants to try it, let them, and stop the script.

---

## If something fails

Prepare all of these before December 30.

| Problem | Do this |
| --- | --- |
| The SAM tab doesn't load or is slow | Stay on Adaptive Sampling. Say that object selection needs a download, and show the recording |
| The museum's internet doesn't work | Use a phone hotspot. If that fails, use the copy on the laptop |
| The site is down | Use the copy on the laptop |
| The laptop fails | Use the second laptop, or show the recording on a phone |
| Nobody can bring a working copy | Someone joins by Zoom and shares their screen from a local copy |

**Copy on the laptop.** Build the released version. These commands assume the tag exists:

```bash
git checkout v0.1.0
```

```bash
npm ci && npm run build
```

```bash
npm run preview
```

Then open `http://localhost:4321`. While there is still internet, open the SAM tab there once and tap an
object. The browser keeps a separate copy of the model for each address, so opening it on the live
site isn't enough. Use a normal window, not a private one. Then turn Wi-Fi off, reload, and check
the opening screen, a style, SAM and the Tutorial.

**Recording.** Make a 2-minute screen recording of the whole script. Keep it on the laptop and on a phone.

---

## Questions for the museum

**Screen and input**
- What size is the screen, and what is its resolution? Is it wide or tall?
- Is it a monitor, a TV, a projector or a touchscreen?
- Will visitors use touch, a mouse or something else?
- Do you provide the computer, or do we? If you do, what is it, and which browser does it have?

**Internet**
- Is there internet in the room? Is it Wi-Fi or a cable? Does it need a login page?
- Does the network block any sites? The SAM tab needs `huggingface.co` and `cdn.jsdelivr.net`,
  and the addresses they send downloads from.
- Can visitors' phones get online in the room?

**Space**
- Where is the nearest power outlet? Is the power turned off at night?
- Is there a stand or a mount? How high is it, and can a child or someone using a wheelchair reach it?
- How bright is the room? Does light fall on the screen?

**Sound**
- Is sound allowed? The Tutorial can read each step aloud. Would you prefer headphones?

**Running it**
- What are the opening hours? We'd like the screen to reset after nobody has used it for a while. The
  current version doesn't do this yet.
- Who turns it on and off, and who should they call if it stops working?
- Do you have rules for accessibility, languages or visitors' photos that we should follow?

---

## Release checklist

Winxon does the steps on GitHub personally. **Do them in this order.**

### Blockers: finish these before step 1

Making the repository public shows every file, every branch, all history, and every issue and pull
request. It can't really be undone, because others may have copied it.

- [x] **License.** MIT, in `LICENSE`.
- [x] **Sample photos.** All from Free Images, public domain or CC0. See [CREDITS.md](../public/samples/CREDITS.md).
- [ ] **Tutorial review.** Chenchen has reviewed the density-weighted relaxation text and math.
- [ ] **Agreement.** Winxon and Chenchen have both said yes to making the repository public, including
      the email addresses in the commit history.
- [ ] **Documents.** Someone has read the files in `docs/` as a stranger would, and trimmed them.
- [ ] **Branches.** Old merged branches are listed, approved by Winxon and deleted.

### 1. Merge

- [ ] Merge the finished branches into `main`.
- [ ] In `CHANGELOG.md`, put the real release date in the heading.
- [ ] In `CREDITS.md`, check that the fonts listed are the fonts the site uses.
- [ ] `package.json` still says version `0.1.0` and `"private": true`.
- [ ] The **Build** check is green on `main`.
- [ ] Freeze. Nothing else is merged before the visit unless it fixes something broken.

### 2. Make the repository public

- [ ] On GitHub: **Settings → General → Danger Zone → Change repository visibility**.
- [ ] Turn on secret scanning in the repository's security settings.

### 3. Set Pages to GitHub Actions

- [ ] **Settings → Pages → Build and deployment → Source: GitHub Actions**.

### 4. Allow version tags

- [ ] **Settings → Environments → `github-pages`**. If it isn't there, create it with that exact name.
- [ ] Under **Deployment branches and tags**, add a **tag** rule for `v*`. Without it, GitHub refuses
      the first deployment.

### 5. Tag

- [ ] From an up-to-date `main`:

```bash
git checkout main && git pull
```

```bash
git tag -a v0.1.0 -m "VoroLens 0.1.0"
```

```bash
git push origin v0.1.0
```

- [ ] In the **Actions** tab, **Deploy to GitHub Pages** is green. If it was refused, check step 4 and
      run the failed job again.

### 6. Check the live site

Use a private window at `https://math-code-art.github.io/voronoi-app/`.

- [ ] The opening screen shows, and Start works.
- [ ] Adaptive Sampling: the default photo, each style, a slider, Relax and Download.
- [ ] SAM: the model downloads, all three samples open, and tapping an object works.
- [ ] Tutorial opens, and going back keeps the mosaic.
- [ ] Reloading works on both the Lens and the Tutorial.
- [ ] `/voronoi-app/learn` leads to the Tutorial.
- [ ] The icon shows in the browser tab.
- [ ] On one iPhone and one Android phone: the opening screen, a style, a slider, the SAM tab, Download and the Tutorial.

### Afterwards

- [ ] In `README.md` and at the top of this file, remove "not live yet".
- [ ] Write the GitHub release from `CHANGELOG.md`.
- [ ] Protect `main`: require a pull request and a green Build check.
- [ ] Winxon emails the address to the co-organizer by December 28.
- [ ] Make a QR code for the address and test it with a phone.

### If a release goes wrong

Every tag that worked can be published again. In **Actions → Deploy to GitHub Pages → Run workflow**,
open **Use workflow from**, choose the older **tag** and run it. Don't choose `main`, or whatever is on
`main` goes live. For the first release there is no older tag, so fix the problem, merge it and tag
`v0.1.1`, or use the copy on the laptop.
