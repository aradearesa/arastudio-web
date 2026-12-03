# ARA Studio website — arastudio.web.id

Static site, no build step. Push to `main` on GitHub → Cloudflare Worker `arastudio-web` deploys in ~1–2 min. Never upload files manually.

ARA Studio = the owner's 3D / motion / video brand (Bandung). Keep it separate from Nakula Labs (graphic design) and Dysa Yulia (AI video): no AI-video or logo-design content here.

## Pages
| Path | What it is | Content lives in |
|---|---|---|
| `index.html` | Home: hero + 5 category cards spinning on a shared spine (inline `<script>` at the end) | card `<a class="category-card">` list |
| `3dgraphic/index.html` | 3D booth viewer (`<model-viewer>`) | `graphicsData` array; models `3dgraphic/*.glb` |
| `3dproduct/index.html` | 3D product & mascot viewer (copy of the booth page) | `graphicsData` array; models `3dproduct/*.glb` |
| `3dmotion.html`, `2dmotion.html`, `video.html` | Header menu + serif headline + curved "corridor" of YouTube panels + copy | `window.GALLERY_VIDEOS = [{ id, title, category? }]` near the end of each file |

Shared by the three motion/video pages: `corridor.css`, `corridor.js` (panels, drag, player, category bar, mobile menu). `video.html` items have `category`; labels in `window.GALLERY_CATEGORY_LABELS`.

## Common edits
- Add a video: append `{ id: "<YouTube id>", title: "..." }` (Video page also `category`) to `GALLERY_VIDEOS`. Thumbnails come from YouTube automatically.
- Add a 3D model: convert to Draco GLB (`gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`), put it in the page folder, add an entry to `graphicsData`.
- Header menu links are repeated in each motion/video page's `<nav class="nav">`; booth/product pages use `.mobile-bottom-nav`.

## Conventions
- Palette: bg `#F8F6F0`, secondary `#F2EFE9`, dark `#2B2D2F`, sage `#94A896`. Fonts: Inter; headlines Instrument Serif.
- Site copy in English. Contact = WhatsApp `https://wa.me/6282298344330`.
- Link preview: `img/og-image.jpg` (1200×630) + og/twitter meta on every page.
- Keep pages light for old phones: compress models, no heavy libraries.
- `3dgraphic/msglow64.glb` has stray giant objects from the source file; fix in Blender, not here.
