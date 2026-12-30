# Components

### 👉 See it on the site: **[divine-benevolence.github.io/components](https://divine-benevolence.github.io/components/)**

<a href="https://divine-benevolence.github.io/components/cpu/"><img src="cpu/cover.png" alt="A photograph of a real processor, standing up as a city at night" width="100%"></a>

What is inside the technology around us, and what is each piece for? One page for each part. You scroll, and a 3D scene takes it apart.

| Page | Shown with | State |
|---|---|---|
| [Processor](https://divine-benevolence.github.io/components/cpu/) | Apple M6, AMD Ryzen, Intel Core Ultra | Written |
| Graphics card | Nvidia, AMD | Next |
| Memory | Laptop memory, the stacks beside AI chips | Planned |
| SSD | Samsung, SanDisk | Planned |
| Motherboard | A desktop board, the inside of a MacBook | Planned |
| Camera | Sony, Samsung | Planned |
| Microphone | A phone's, a studio's | Planned |
| Speaker | A MacBook's, a hi-fi's | Planned |
| Monitor | OLED, mini-LED | Planned |
| System in a package | Apple Watch, Galaxy Watch | Planned |
| Ports | USB-C, HDMI, DisplayPort | Planned |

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
| [`engine/base.css`](engine/base.css) | The look shared by all pages |
| [`cpu/world.js`](cpu/world.js) | What stands in the processor's world |
| [`cpu/page.js`](cpu/page.js) | Where the camera stands at each stop, and what is lit |
| [`tools/build-die.py`](tools/build-die.py) | Turns a photograph of a chip into a city |

To run it, start `python3 -m http.server` in this folder and open `localhost:8000`. Add `?fine` to an address for full sharpness on a slow machine.

**A new page** needs a folder with an `index.html` whose sections carry `data-view`, a file that builds its boxes, and one that says how each view looks. Copy `cpu/` and start from there.

**Photographs of the Ryzen** are by [Fritzchens Fritz](https://commons.wikimedia.org/wiki/Category:Photographs_by_Fritzchens_Fritz), CC0. Everything else is under the [MIT licence](LICENSE).
