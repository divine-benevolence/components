# Components

### 👉 See it on the site: **[divine-benevolence.github.io/components](https://divine-benevolence.github.io/components/)**

<a href="https://divine-benevolence.github.io/components/cpu/"><img src="cpu/cover.png" alt="A photograph of a real processor, standing up as a city at night" width="100%"></a>

What is inside the technology around us, and what is each piece for? One page for each part. You scroll, and a 3D scene takes it apart.

| Page | Shown with | State |
|---|---|---|
| [Processor](https://divine-benevolence.github.io/components/cpu/) | Apple M6, AMD Ryzen, Intel Core Ultra | Written |
| [AI accelerator](https://divine-benevolence.github.io/components/ai/) | Nvidia Rubin, Google TPU | Written |
| [Wi-Fi, 5G and GPS](https://divine-benevolence.github.io/components/radio/) | Apple N1 and C2, Qualcomm | Written |
| [Motion sensors](https://divine-benevolence.github.io/components/motion/) | Bosch, ST | Written |
| [Face ID and LiDAR](https://divine-benevolence.github.io/components/face/) | Apple, Google Pixel | Written |
| [Monitor](https://divine-benevolence.github.io/components/screen/) | OLED, mini-LED | Written |
| [Camera](https://divine-benevolence.github.io/components/camera/) | iPhone 18 Pro, Galaxy S26 Ultra | Written |
| [The machine that prints chips](https://divine-benevolence.github.io/components/euv/) | ASML's NXE and High-NA EXE | Written |
| [Memory](https://divine-benevolence.github.io/components/memory/) | DDR5, LPDDR5X | Written |
| [Graphics card](https://divine-benevolence.github.io/components/gpu/) | Nvidia RTX 5090, AMD RX 9070 XT | Written |
| [Touch and fingerprint](https://divine-benevolence.github.io/components/touch/) | Galaxy S26 Ultra and Touch ID | Written |
| [Battery and charger](https://divine-benevolence.github.io/components/battery/) | A phone's battery and an electric car's | Written |
| [SSD](https://divine-benevolence.github.io/components/ssd/) | Samsung and SanDisk | Written |
| [Motherboard](https://divine-benevolence.github.io/components/board/) | A desktop board and a MacBook Pro | Written |
| [Ports](https://divine-benevolence.github.io/components/ports/) | USB-C, HDMI and DisplayPort | Written |
| [Microphone](https://divine-benevolence.github.io/components/mic/) | The one in a phone and the one in a studio | Written |
| [Speaker](https://divine-benevolence.github.io/components/speaker/) | MacBook Pro and HomePod | Written |
| [System in a package](https://divine-benevolence.github.io/components/watch/) | Apple Watch and Galaxy Watch | Written |

## What every page has

1. **One moving light** with a reason to be there. On the processor page it is the key you pressed.
2. **A question before each part**, a stop that answers it, and why the part is needed.
3. **At least two real products**, compared along the way.
4. **A box at the end**: what to remember, one line for each part.
5. **Sources**, and an honest list of what was drawn from imagination.
6. **A text-only version**, for readers and browsers that want it.

## How it is built

Plain HTML, CSS and WebGL 2. No framework, no build step.

| Where | What |
|---|---|
| [`engine/stage.js`](engine/stage.js) | Draws worlds made of boxes, light and words |
| [`engine/journey.js`](engine/journey.js) | Turns scrolling into a walk from one view to the next |
| [`engine/kit.js`](engine/kit.js) | Building blocks for a new page: rings, towers, little cities, and stops |
| [`engine/base.css`](engine/base.css) | The look shared by all pages |
| [`engine/i18n.js`](engine/i18n.js) | Shows the pages in Chinese, from the generated dictionaries in `i18n/`. The same file as in the guides |
| [`cpu/world.js`](cpu/world.js) | What stands in the processor's world |
| [`cpu/page.js`](cpu/page.js) | Where the camera stands at each stop, and what is lit |
| [`tools/build-die.py`](tools/build-die.py) | Turns a photograph of a chip into a city |

To run it, start `python3 -m http.server` in this folder and open `localhost:8000`. Add `?fine` to an address for full sharpness on a slow machine.

**A new page** needs a folder with an `index.html` whose sections carry `data-view`, a file that builds its boxes, and one that says how each view looks. Add its address to `sitemap.xml`. Copy `motion/`, the smallest, and start from there.

**Smooth scrolling is a rule here.** Everything a page needs is built, sent to the graphics card and drawn once before the page opens. While you scroll, nothing is made, measured or loaded. A slow device draws fewer pixels, and only that.

**Photographs of the Ryzen** are by [Fritzchens Fritz](https://commons.wikimedia.org/wiki/Category:Photographs_by_Fritzchens_Fritz), CC0. Everything else is under the [MIT licence](LICENSE).
