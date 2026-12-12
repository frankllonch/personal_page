# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server with Turbopack
npm run build    # Production build with Turbopack
npm run start    # Start production server
npm run lint     # Run ESLint
```

No test suite is configured.

## Architecture

**Framework:** Next.js 16 App Router + React 19 + TypeScript
**Styling:** Tailwind CSS 4, with a small set of plain classes in `app/globals.css` (`.label`, `.boxes`/`.box`, `.rule`, `.soft`)
**Motion:** only the GSAP text scramble on hover (`components/wierdtext.tsx`), the intro car animation (`components/loader.tsx`) and the cursor, which is a small 3D head (`components/face.tsx`). No shader background, no framer-motion, no 3D tilt on boxes — the previous design is kept on the `v1-shader-design` branch/tag. The one exception, on purpose, is section 04 (see "Useless stuff" below): its two windows move and are in colour.

### Content

All copy lives in two files; edit these and nothing else to change what the page says:

- `lib/data.ts` — `site` (statement, facts, links), `works`, `education`
- `lib/projects.ts` — the project boxes (title, description, link, year, tags, status)

### Useless stuff

Section 04, titled exactly `useless stuff u didnt know u needed` (lowercase, no apostrophe, on purpose). Two windows in `components/useless/`:

- `window.tsx` — the shell: a still thumbnail and Start, runs in place, expands over the page by changing only its CSS position (so nothing restarts). A small window takes wheel and drag only after a click and gives them back on Esc, a click elsewhere, or leaving the screen. Nothing heavy loads before Start
- `radar.tsx` — flight radar: MapLibre map (`lib/useless/map-style.ts`, OpenFreeMap tiles, no key) with rings, sweep and planes drawn on a canvas over it. Hovering (or tapping) a plane shows a card with everything known about it; the full list slides up from the bar under the map and is shut by default. Loaded with `next/dynamic` so `maplibre-gl` stays out of the page bundle
- `app/api/planes/route.ts` — the plane feeds send no CORS header, so this route calls them: adsb.lol, adsb.fi as backup, routes by callsign from adsbdb. No keys. adsb.lol allows 500 requests a day per IP, hence the 10 s CDN cache, the pause off screen and the sleep after 5 minutes. Coordinates are rounded to two decimals in the browser
- `lib/useless/routes.ts` — invented routes for planes with no known one: real places only, absurd pairings, never labelled as invented (the footer line says routes are invented when unknown). Aircraft types are always real
- `shader.tsx` — an iframe on `public/useless/wavy-shader/`, a copy of `graphicalexperiments/wavy-shader` with one addition at the end of `main.js` (`window.wavy`, used to fold the panel and stop drawing off screen). Vendored three.js, excluded from lint
- Thumbnails are `public/useless/radar.webp` and `wavy-shader.webp` (1200×1080)

### Project detail pages

A project gets its own page at `/projects/<slug>` when a file in `lib/details/` describes it:

- `lib/details/types.ts` — the page is data: a hero plus a list of blocks (`stats`, `pipeline`, `layers`, `mindmap`, `custom`)
- `lib/details/<project>.ts` — one file per project; register it in `lib/details/index.ts`. Its box on the home page then links to the page instead of the external link
- Layout of every detail page: facts in a column beside the title and pitch (under them on narrow screens), the stats row, then each other block as a numbered section folded shut (`Section collapsible`, a native `<details>`), so the page opens as a list of its sections. A page with a single section (Claudia Valsells) starts with it open
- `app/projects/[slug]/page.tsx` draws it; `components/detail/` holds one component per block type (`blocks.tsx` maps type to component), `app/projects/detail.css` their styles
- One-off pieces for a single project (e.g. `review-demo.tsx`, `tariff-flow.tsx`, `tariff-demo.tsx`) are `custom` blocks, registered in `components/detail/blocks.tsx`
- Motion here is allowed beyond the home page's rule: canvas dots in the pipeline and a CSS 3D stack, both paused off screen and still under `prefers-reduced-motion`. No new dependencies
- Colour lives only here: each project sets one `accent` (title, numbers, buttons, active states, its box on the home page); diagrams add amber for waiting, red for refused, grey for dropped. The page itself stays black with white type
- Client work stays anonymous: no client, supplier or product names, and simulated numbers are labelled as simulated. Two exceptions, both on purpose: Tariff Generator names Let's Pause (not its owner), speaks as e-kro ("we"), and uses invented products in its demo; the Claudia Valsells page names her and the designer (Laia Puig), and its demos (`components/detail/effects/`, one file per effect, ported from the `prototype2` repo) use flat colour blocks and never her artwork

### Components

- `app/page.tsx` — the single page: Statement and facts, Projects, Experience, Education, Contact
- `components/face.tsx` — the cursor on every page (mounted in `app/layout.tsx`): a small 3D model of the head, drawn with hand-written WebGL, no library, pinned to the pointer in place of the arrow (`html.head-cursor` hides the arrow while it shows). It looks the way the pointer is moving (yaw up to about 65°, some pitch) and faces front again at rest, then stops drawing until the pointer moves. Holding a click drops its jaw, a square puppet cut made in the vertex shader (no second mesh). Not loaded on touch screens or under reduced motion; over the shader iframe it listens inside the iframe (same origin), so it works there too. `public/head/head.bin` is the mesh (about 17,000 vertices, 420 KB), `public/head/skin.webp` its texture (four panels: front, back, left, right). Both come from `scripts/build-head.py`: a front photo is the main reference (outline, face relief from landmarks, skin of everything facing front), a phone video of the head turning gives the side profile's depth and the skin of the sides. The back of the head is a guess, which is why the turn stops short of it
- `components/section.tsx` — numbered section header on a hairline
- `components/project-box.tsx`, `components/entry-box.tsx` — boxes in the hairline grid; hover inverts them
- `components/top-bar.tsx` — fixed, no strip behind it, drawn in `mix-blend-mode: difference` so it inverts over whatever scrolls under it
- `components/wierdtext.tsx` — GSAP SplitText + ScrambleText; splits words and chars, chars are `pointer-events: none` (WebKit drops clicks otherwise)
- `components/loader.tsx` — intro; frames in `public/loader`, generated by `scripts/build-loader.mjs` from `assets-src/`

### Style

- Two tshirts: white (light, the default since Dec 2026: `data-theme="light"` on `<html>`) and black (dark: the inks in `:root`, white type, hairlines `rgba(255,255,255,.28)`), switched in the top bar and kept in localStorage only when black; no rounded corners, shadows or blur
- Inter, local (`public/fonts/inter`, 400/400i/700/800/900)
- The gallery is a separate repo/site (frankllonch/gallery), deliberately not linked from here
- Path alias `@/` maps to the repo root
