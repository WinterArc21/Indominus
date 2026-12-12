# Forest Crossing

Orbit an Indominus rex and an Indoraptor as they walk through a rain-soaked forest. The interactive scene uses WebGL 2 and Three.js. Both animals have a 35-bone rig, a continuous body mesh, procedural scales and a walk cycle with planted feet.

![Indominus rex and Indoraptor in the interactive forest](docs/forest-crossing.jpg)

## Open the scene

Download [Forest-Crossing.html](dist/Forest-Crossing.html) using GitHub’s **Download raw file** button and open it in a browser with hardware acceleration. The HTML includes the models, textures, audio and source archive.

To serve both the viewer and the earlier film from a local clone, run the following command from the repository root with Node.js 22 or newer.

```sh
node server.cjs
```

Open [the viewer](http://127.0.0.1:3000/) or [the 22-second film](http://127.0.0.1:3000/film). Set the `PORT` environment variable to use a different port.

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

## Files

- [Indominus rex](models/Indominus_rex.glb) and [Indoraptor](models/Indoraptor.glb) are animated GLBs for Blender and other glTF viewers. Play the in-place `Walk_and_roar` clip to see three strides. The interactive scene adds the moving environment, light through the canopy, water and sound.
- [Viewer source archive](dist/Forest-Crossing-source.zip) contains the editable interactive project and its assets. The same source is available at the repository root.
- [Forest Crossing MP4](film/Forest-Crossing.mp4) is the earlier 2.5D film. Its [renderer, artwork and sound generator](film/) are separate from the interactive 3D models.
- [Technical notes](README.txt) cover mesh generation, animation, rendering and model scale.

| Indominus rex | Indoraptor |
| --- | --- |
| ![Indominus rex](docs/indominus.jpg) | ![Indoraptor](docs/indoraptor.jpg) |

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

To regenerate the earlier film on a system with EGL, OpenGL and FFmpeg, install the film dependencies in a Python environment and run the renderer. It writes to `film/rendered.mp4` by default.

```sh
python3 -m pip install numpy scipy moderngl opencv-python-headless
bash film/render.sh
```

This fan project interprets the Jurassic World creatures from visual references. The meshes and rigs are generated in code. See the included [Three.js](three-license.txt) and [fflate](fflate-license.txt) licenses.
