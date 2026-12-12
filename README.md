# Forest Crossing

Orbit an Indominus rex and an Indoraptor as they walk through a rain-soaked forest. The interactive scene uses WebGL 2 and Three.js. The Indominus has a broad skull, an uneven ridge of bony plates and a heavy two-legged stride. The narrower Indoraptor drops into a four-limbed stalk and rises to call. Each has a continuous body mesh and a 52-bone rig.

Press **F** to follow the head, then **R** to see the jaw and tongue move. Orbit to the side to watch the skin over the hips bunch as each leg takes weight. The viewer varies scale size across the face, body and joints. Hardware graphics add moving reflections, cast shadows and background blur on supported devices.

![Indominus rex and Indoraptor in the interactive forest](docs/forest-crossing.jpg)

## Open the scene

Download [Forest-Crossing.html](dist/Forest-Crossing.html) using GitHub’s **Download raw file** button and open it in a browser with hardware acceleration. The HTML includes the models, textures, audio and source archive.

To serve the viewer from a local clone, run the following command from the repository root with Node.js 22 or newer.

```sh
node server.cjs
```

Open [the viewer](http://127.0.0.1:3000/). Set the `PORT` environment variable to use a different port.

| Action | Control |
| --- | --- |
| Orbit, zoom, pan | Drag, scroll, right-drag |
| Touch controls | Drag, pinch, two-finger drag |
| Select Indominus, Indoraptor, both | 1, 2, 3 |
| Pause or resume | Space |
| Roar | R or the Roar button |
| Follow the head | F |
| Reset camera | Home |
| Inspect from underneath | Tree button for studio mode |

## Deploy on Vercel

Import this repository into Vercel. The included configuration builds the project with `npm run build`, serves `dist/`, and opens the viewer at `/`. No environment variables are required.

## Files

- [Indominus rex](models/Indominus_rex.glb) and [Indoraptor](models/Indoraptor.glb) are animated GLBs for Blender and other glTF viewers. Play the in-place `Walk_and_roar` clip to see three strides. The interactive scene adds the moving environment, light through the canopy, water and sound.
- [Viewer source archive](dist/Forest-Crossing-source.zip) contains the editable interactive project and its assets. The same source is available at the repository root.
- The [2.5D film source](film/) includes the renderer, artwork and sound generator for local rendering.
- [Technical notes](README.txt) cover mesh generation, animation, rendering and model scale.

| Indominus rex | Indoraptor |
| --- | --- |
| ![Indominus rex](docs/indominus.jpg) | ![Indoraptor](docs/indoraptor.jpg) |

[Compare the old and new heads at the same angle](docs/head-comparison.jpg). The top row shows the Indoraptor and the bottom row shows the Indominus. The revised meshes have carved nostrils, new snout profiles and realigned teeth.

## Build and test

The compiled mesh data is included. To regenerate the viewer and source archive in `dist/`, run these commands with Node.js 22 or newer.

```sh
npm ci
node build.cjs
```

Run the movement checks with Bash. The Blender import check is optional.

```sh
bash tests/run.sh
blender -b -P tests/importcheck.py
```

For repeatable camera checks, install Playwright separately and set `CHROMIUM` to your Chromium executable, or use the browser installed by Playwright. The command below writes JPEGs into `.cache/views/`. Each argument selects the animal (0 or 1), camera, optional roar intensity, stride phase and time in seconds. Set `FULL=1` to test the full graphics path.

```sh
node tests/views.cjs 0-front 0-oblique 1-oblique 1-lateral 1-over 0-face-.82-.32 0-side 1-sf 1-sr
```

To regenerate the earlier film on a system with EGL, OpenGL and FFmpeg, install the film dependencies in a Python environment and run the renderer. It writes to `film/rendered.mp4` by default. After rendering, open `film/film-player.html` locally to watch it.

```sh
python3 -m pip install numpy scipy moderngl opencv-python-headless
bash film/render.sh
```

This fan project interprets the Jurassic World creatures from visual references. The meshes and rigs are generated in code. See the included [Three.js](three-license.txt) and [fflate](fflate-license.txt) licenses.
