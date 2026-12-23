# Rewind: retro photo editor (`/rewind`)

**Why:** a personal photo app with the vintage looks its owner likes in the "ism" iPhone app, without skin turning red.

**Goals:** one-tap Vintage and Retro 80s filters, camera "lenses" led by a dreamy toy-camera glow, adjustments, textures, date stamp, film borders, saved mixes, live camera, full-quality save.
**Non-goals (for now):** video, AI edits, collages, accounts, the other filter families.
**Must not:** redden skin, upload photos, reuse ism's name, icons or textures.

## Approaches
1. **WebGL in the browser, as a page on this site (chosen).** Works on any phone, live preview, photos stay on the device.
2. Native iPhone app. Better camera access, but needs a Mac, a developer account and review.
3. Server-side processing. Slower, costs money, and photos would leave the phone.

## How it works
- `public/rewind/looks.bin`: 24 colour tables (17x17x17 RGB), one per look, in the order of `LOOKS` in `src/lib/rewind/looks.ts`. They were fitted from before/after screenshots. Colours in the skin range are limited so they never come out redder than they went in (filters only).
- `engine.ts`: adjust and filter, then glow and softness, then lens colour, textures and grain. Texture and glow sizes scale with the photo, so the preview matches the saved file.
- `compose.ts`: borders and date stamp, drawn on a 2D canvas.
- Lens tables already contain a full look, so their colour is reduced when a filter is also on.
- Exports are capped at 16 megapixels, the iPhone browser canvas limit.
- The site blocks camera access globally; `next.config.ts` allows it for `/rewind` only. Link to it with a plain `<a>` so that header applies.
