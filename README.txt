FOREST CROSSING   /   Interactive 3D study
Third edition   /   Forest light, skin and motion

Open Forest-Crossing.html in a current browser with WebGL 2. It runs offline.
Drag to orbit, pinch or scroll to zoom, right-drag or use two fingers to pan.
The tree button toggles studio mode for unrestricted inspection, including below.
Space pauses or resumes motion. R calls the animals. F focuses the head.
1 / 2 / 3 select Indominus, Indoraptor, or both. Home resets the view.
The first click on Roar enables audio unless you have explicitly muted it.

Open Downloads to export either animal as a GLB. Each model includes a 52-bone
rig and a looping in-place Walk_and_roar clip. The viewer scrolls the ground
at the speed of the planted foot. Play the clip in a 3D editor to see it move.
For a moving character, translate the rig and skinned meshes together.
The Indominus travels 3.441 metres per cycle. The Indoraptor travels 2.162.
Each exported clip lasts three cycles. Keep the default species scale.

The GLBs contain the animated models and standard PBR materials with baked
vertex pigmentation and tiled scale maps. The browser additionally projects
the skin texture along three axes. Compression deepens the folds around
the hips and throat. Canopy light, changing wet highlights, depth of field,
reflections, rain and water impacts are viewer effects.
The lighter rendering path for software graphics uses simplified foliage,
reduced resolution, a static reflection and no depth pass. Hardware acceleration
is recommended. Add ?lite or ?full to the viewer URL to choose manually.

Rebuild from this directory with Node 22 or newer
  npm ci
  node build.cjs

The standalone viewer and the source archive appear in dist/.
The two .bin mesh files are included, so Python is optional.
To change the anatomy edit sculpt.py and regenerate them before building
  python3 -m pip install numpy scipy scikit-image fast-simplification
  python3 sculpt.py

sculpt.py blends lofts, tapered sections and muscle volumes into implicit
surfaces, extracts a triangle mesh and records the regional influences.
connective.js diffuses bone weights across that mesh, including intermediate
bones for the gluteal mass, shoulder blades and breathing flanks.
animal.js builds the rig, face, teeth and extremities, solves the leg poses
and records the animation. geometry.js creates swept surfaces and scale maps.
surface.js handles the wet skin shading, canopy illumination and reflections.
lens.js uses a depth texture to soften distant scenery on supported GPUs.
habitat.js creates the forest, banks, rain, ripples and splashes.
main.js controls the camera, clock, audio, UV chart projection and GLB export.
audio.py contains the synthesizer used to create the included sounds.

The images forest.jpg and plants.webp supply distant scenery and understory.
The two animals are coded 3D interpretations of the Jurassic World creatures
in the supplied references. Their muscle deformation uses weighted bones.
No original studio model, rig or motion capture is used.
