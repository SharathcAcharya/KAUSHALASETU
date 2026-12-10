# KaushalaSetu — Authentic Workshop Photography & 3D Asset Guide

While the platform now features real-time procedural 3D WebGL models (Three.js) for both the Goldsmith and Woodcraft journeys, adding **authentic workshop photography** will further elevate trust and regional authenticity.

## Recommended Original Photography to Collect
1. **Goldsmith Workshop (`public/journey/goldsmith/`)**
   - `stage-01-raw-gold.jpg`: Macro photo of pure gold/silver grain or bar on a workbench.
   - `stage-02-melting.jpg`: Authentic crucible heating/melting shot (from a safe distance).
   - `stage-03-shaping.jpg`: Ingot mould or wire-drawing plate (*kambi*) in use.
   - `stage-04-craftsmanship.jpg`: Close-up of artisan hands doing engraving, filigree, or stone setting.
   - `stage-05-finished.jpg`: Completed traditional Coastal Karnataka jewellery piece.

2. **Woodcraft Workshop (`public/journey/woodcraft/`)**
   - `stage-01-timber.jpg`: Seasoned teak or jackfruit timber logs showing natural grain.
   - `stage-02-drawing.jpg`: Artisan's hand-drawn door/window elevation sketch on paper.
   - `stage-03-joinery.jpg`: Door frame stiles, rails, and mortise-and-tenon assembly.
   - `stage-04-carving.jpg`: Close-up of chisel carving a traditional lotus or temple border relief.
   - `stage-05-installed-door.jpg`: Completed carved wooden door installed in a traditional home entrance.

## Optional `.glb` 3D Scans
- If you later capture photogrammetry or Blender `.glb` models of a carved door panel or necklace, place them in `public/models/` and load them via `GLTFLoader` from `three/examples/jsm/loaders/GLTFLoader.js` inside `WoodcraftCanvas` / `GoldsmithCanvas`.
