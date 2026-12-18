# World look

The city reads as an architectural scale model: matte clay materials, a muted palette, soft shadows and faceless figures. Nothing is downloaded. Every mesh is generated in code, so the whole `public/` folder stays small.

- **Palette:** clay whites and greys per district, muted greens for planting, one accent (`#e8734a`) for the player, doors and interactive things.
- **Ground:** flat matte materials from `surfaces.ts`. No photo textures.
- **People:** `characters.ts` builds a clay figure (tapered limbs, sphere head, no face). The hero adds an accent scarf.
- **Vehicles:** one procedural coupe body (`coachwork.ts`) for the player and traffic, in muted paints.
- **Planting:** instanced shrubs and trees from `city-models.ts`.
- **Light:** warm key light, cool fill, windows and lamp heads glow at night. No ground light discs.
