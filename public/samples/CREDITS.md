# Credits

## Sample photos

All six come from [Free Images](https://free-images.com/), which says every image on the site is public
domain or CC0, free to download and use. Neither needs a credit, but we record the source anyway. Source
confirmed by Winxon on December 21, 2026. The page address of each photo wasn't kept.

| File | What it shows | Used in 0.1.0 |
| --- | --- | --- |
| `sam_sample0.jpg` | Rocky mountain peak above green hills | SAM tab, first sample |
| `sam_sample1.jpg` | Citrus fruit, whole and cut, on white | SAM tab, second sample |
| `sam_sample2.jpg` | Hummingbird beside pink flowers | Default photo on the Adaptive tab, and SAM tab, third sample |
| `giraffe.jpg` | Close-up of giraffe skin | Not shown on any page |
| `honeycomb.jpg` | Close-up of honeycomb | Not shown on any page |
| `leaf.jpg` | Close-up of a green leaf | Not shown on any page |

Every file in this folder is published with the site, even one that no page shows.

The first two SAM samples were made smaller, to 2048 pixels on the long side.

## Selection models

On computers with WebGPU, the SAM tab uses **SlimSAM**, in the version prepared for browsers as
[`Xenova/slimsam-77-uniform`](https://huggingface.co/Xenova/slimsam-77-uniform). It is based on
[`nielsr/slimsam-77-uniform`](https://huggingface.co/nielsr/slimsam-77-uniform).
On phones, tablets and browsers without WebGPU, it uses **EdgeTAM**, as
[`onnx-community/EdgeTAM-ONNX`](https://huggingface.co/onnx-community/EdgeTAM-ONNX). It is based on
[`yonigozlan/EdgeTAM-hf`](https://huggingface.co/yonigozlan/EdgeTAM-hf).

License for both: [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0), as stated on their model pages.
The browser downloads them from Hugging Face. They aren't stored in this repository.

## Fonts

All three use the [SIL Open Font License 1.1](https://openfontlicense.org).

| Font | Used for | Copyright |
| --- | --- | --- |
| [Fraunces](https://github.com/undercasetype/Fraunces) | Titles | The Fraunces Project Authors |
| [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) | Reading text | The Atkinson Hyperlegible Next Project Authors |
| [IBM Plex Mono](https://github.com/IBM/plex) | Headings and numbers | IBM Corp. |
