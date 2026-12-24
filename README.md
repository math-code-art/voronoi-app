# VoroLens

Interactive Voronoi mosaics for **Algorithmic Forms** (Oceanside Museum of Art, August 2027).
Built by Math + Code + Art, UCLA Mathematics.

VoroLens started as a demo page on the [Math + Code + Art website](https://math-code-art.github.io/vorolens)
(that's **v0**). This repo is where it grows into a standalone exhibition piece.
See [docs/ROADMAP.md](docs/ROADMAP.md) for where v1 and v2 are headed.

## Version 0.1.0

The first public version, being prepared for a museum visit on December 30, 2026. It is a preview
of the exhibition piece, not the finished one. It has two pages:

- **Lens** turns a photo into a Voronoi mosaic, either the whole picture or only the object you tap.
- **Tutorial** shows, step by step, how that same mosaic was made.

**Live address (not live yet):** `https://math-code-art.github.io/voronoi-app/`.
It is planned to open on December 27, 2026, and will move to the group's own domain later.

See [CHANGELOG.md](CHANGELOG.md) for what's in this version, and
[docs/MUSEUM_DEMO.md](docs/MUSEUM_DEMO.md) for the demo script and the release checklist.

## Run it locally

Requires Node 20+.

```bash
npm ci
npm run dev        # http://localhost:4321
npm test           # unit tests
npm run build      # static site in dist/
npm run preview    # serves dist/ at http://localhost:4321
```

`npm run dev` also exposes the app on your local network and prints a **Network**
URL. On an iPhone connected to the same Wi-Fi, open that printed URL, make a Lens
result, then choose Tutorial. Keep the development server running; images and
workspace state stay within each device's browser. This is local development, not
a public deployment. Phones can't use WebGPU on this plain `http://` address, so SAM
behaves differently there than it will on the live site.

## Build for a path

The site can live under a path, such as `/voronoi-app/` on GitHub Pages. Set `SITE_BASE`
when building, then check that no link falls outside the path:

```bash
SITE_BASE=/voronoi-app/ npm run build
SITE_BASE=/voronoi-app/ node scripts/check-base.mjs
```

Without `SITE_BASE`, the site is built for the root of a domain (`/`). Pull requests build
and check both. A version tag (`v*`) publishes the site through `.github/workflows/deploy.yml`.

## What's here

| Path | What it is | Owner |
| --- | --- | --- |
| `src/pages/index.astro` | **Lens** page: Adaptive Sampling and SAM tabs | Winxon |
| `src/components/VoronoiMosaicDemo.astro` | Density → sampling → Voronoi → Lloyd pipeline (whole image) | Winxon |
| `src/components/SamMosaicDemo.astro` | Same pipeline restricted to the objects SAM selects | Winxon |
| `src/lib/voronoi/` | The engine both tabs share: density, sampling, cells, Lloyd relaxation, drawing | Winxon |
| `src/components/workers/mosaic.worker.js` | Paints moving frames and the sharp 2048 px copy off the main thread | Winxon |
| `src/components/workers/sam.worker.js` | SAM in a Web Worker (transformers.js): SlimSAM with WebGPU, EdgeTAM on phones | Winxon |
| `src/pages/tutorial.astro` | **Tutorial** page: the current Lens execution, real artifacts and optional mathematics | Chenchen |
| `src/styles/global.css` | Design tokens, including the UCLA blue/gold palette | — |

The two pages are **Lens** (`/`) and **Tutorial** (`/tutorial`). Legacy `/learn` URLs
redirect to Tutorial. `src/components/tutorial/` and `src/lib/trace/` display the actual
Lens computation without resampling. The previous `src/components/learn/` sample study
is preserved as historical work. See [the trace implementation report](docs/TUTORIAL_TRACE.md)
for artifact provenance, QA, storage/reload limits and preview status.

Everything runs client-side. Images never leave the browser.

The first time someone opens the SAM tab, the browser downloads the selection model from
Hugging Face: about **40 MB** on computers with WebGPU, or about **21 MB** on phones, tablets
and other browsers. It also downloads
3 to 6 MB of code from jsDelivr to run the model. The browser normally keeps both for next time.

## Color palette

The palette tokens live at the top of `src/styles/global.css` (`--ucla-*`). They use the
official UCLA brand values. To change a color, change it there. The canvas drawing code
can't read those tokens, so `src/lib/presets.js` repeats a few of them. Use gold as a fill
(active tabs, highlights), not as text on white, because it fails contrast.

## Working together

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first push. The short version:
**never commit to `main`.** Branch, push, open a PR, and get a review.

## Credits and license

Photo, model and font credits are in [public/samples/CREDITS.md](public/samples/CREDITS.md).
The code is released under the [MIT License](LICENSE).
