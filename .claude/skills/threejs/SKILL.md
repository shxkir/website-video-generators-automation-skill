---
name: threejs
description: "Three.js reference for 3D websites and scenes: scene setup, geometry, materials, lighting, textures, loaders, animation, shaders, post-processing, interaction, performance and React Three Fiber. Use when writing or debugging Three.js, WebGL or 3D web code."
---

# Three.js

Read only the files the task needs. In a site made with cinematic-3d-site, its own `references` come first. Check APIs against the installed Three.js version.

| Read | For |
|---|---|
| `references/threejs-animation.md` | Keyframe, skeletal and morph-target animation, procedural motion and clip blending, on WebGL or with WebGPU and TSL. |
| `references/threejs-asset-pipeline.md` | Shrinking glTF assets for three.js with gltf-transform: inspect, validate and optimize commands, Draco, meshopt and quantization, KTX2, WebP and AVIF textures, the loader setup each output needs, and gltfjsx for React. |
| `references/threejs-audio.md` | Sound in three.js: background music, positional 3D audio with falloff and direction, the browser autoplay rule, overlapping effects, filters, fades and audio-reactive visuals, on WebGL or with WebGPU and TSL. |
| `references/threejs-exporters.md` | Saving three.js content to files in the browser: glTF and GLB, STL for 3D printing, USDZ for iPhone AR, OBJ, PLY, HDR render targets and screenshots, with downloads, on WebGL or with WebGPU and TSL. |
| `references/threejs-fundamentals.md` | Start here for any new 3D page, demo, game or visual in the browser, even a single index.html: the current three.js version and imports, scene, camera, renderer, tone mapping, animation loop, transforms and cleanup, on WebGL or with WebGPU and TSL. |
| `references/threejs-geometry.md` | Creating and shaping three.js geometry: built-in shapes, 3D text, vertex buffers and attributes, merging, instancing, batching, point clouds and lines, on WebGL or with WebGPU and TSL. |
| `references/threejs-interaction.md` | Picking with raycasting, camera controls, transform gizmos, drag, hover and box selection for three.js, identical under WebGL and WebGPU. |
| `references/threejs-labels.md` | Labels, tooltips and embedded HTML in three.js scenes: flat and 3D-transformed DOM overlays, canvas-text sprites, hiding labels behind objects, clicks and cleanup, on WebGL or with WebGPU and TSL. |
| `references/threejs-lighting.md` | Light types and physical units, shadow maps, HDR environment lighting, light probes, and lighting performance, on WebGL or with WebGPU and TSL. |
| `references/threejs-loaders.md` | Loading three.js assets: glTF with Draco, meshopt and KTX2 compression, other model formats, textures, HDR and EXR environments, progress, caching, cloning and disposal. |
| `references/threejs-materials.md` | Choosing and configuring three.js materials - unlit, diffuse, specular, PBR, toon, point and line materials - shared properties like blending and stencil, environment response, and the WebGPU node-material and TSL equivalents. |
| `references/threejs-performance.md` | Measuring and optimizing three.js speed: render statistics, memory counters, fewer draw calls via merging, instancing, batching and LOD, fill rate, shadows, CPU work per frame, shader stalls and GPU compute for particles, WebGL or WebGPU with TSL. |
| `references/threejs-physics.md` | Physics for three.js with Rapier: rigid bodies, colliders from meshes and models, fixed-step loops with interpolation, instanced bodies, forces, collision events, ray casts and character movement, on WebGL or with WebGPU and TSL. |
| `references/threejs-postprocessing.md` | Three.js post-processing: composer pass chains, built-in renderer effects, and the WebGPU/TSL node pipeline — bloom, depth of field, ambient occlusion, custom screen effects. |
| `references/threejs-react-three-fiber.md` | Building three.js scenes from React with React Three Fiber and drei: renderer setup, the scene graph as JSX, frame-loop, state and loading hooks, pointer events, and adaptive performance, on WebGL or with WebGPU and TSL. |
| `references/threejs-shaders.md` | Custom GLSL vertex and fragment shaders: uniforms, varyings, shader chunks, extending built-in materials, instanced attributes, plus the same effects as node materials with TSL on WebGPU. |
| `references/threejs-textures.md` | Three.js textures: image loading, color spaces, UV channels and transforms, texture types from canvas to HDR and KTX2, render targets, texture memory. |
| `references/threejs-webxr.md` | VR and AR in three.js with WebXR: session buttons, headset camera rigs, controllers and hands, pointing, grabbing, teleporting, AR surface placement and comfort settings, on WebGL or with WebGPU and TSL. |

From [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) at commit `9dd1234`, MIT licence in `LICENSE.txt`.
The reference files are its skills with their headers removed.
