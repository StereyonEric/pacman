# Bloomhollow Apiary — Art Direction

**One sentence:** a hand-painted storybook map of a summer garden, seen from a
gentle ¾ top-down angle — warm, soft, saturated but never garish, full of tiny
moving life, with honey-gold as the hero colour.

## Feel

* Gouache / watercolour picture book, not flat vector clip-art and not pixel art.
  Shapes are soft and organic: wobbly edges, layered blobs, gentle gradients,
  small highlights. Nothing perfectly geometric unless it is man-made.
* Calm and cosy. Motion is gentle and continuous (sway, shimmer, drifting
  petals, smoke, wing blur) — never jittery or frantic, even at 16× speed.
* Readability first: bees must always pop against the garden (bright yellow +
  dark stripes + pale wing blur + a soft ground shadow). Information overlays
  must stay legible at night.

## Light & shadow

* Static shading assumes light from the **upper-left** (highlights top-left,
  core shadows bottom-right).
* **Cast shadows are dynamic**: they follow `BH.Env.sun` (`shadowX/Y` offset per
  unit height, `shadowAlpha`). Morning shadows stretch west, evening east, short
  at noon, gone at night and faint under heavy cloud. Shadow colour: a cool,
  translucent green-black (`rgba(32,52,24,α)`), soft edges, never pure black.
* Night: deep blue multiply tint (`#1d2a55`) with warm window and lamp pools
  (`#ffcf7a`, `#ffd98f`), fireflies, moonlit water. Dawn/dusk: peach and rose
  tints; noon: neutral and bright.

## Palette (BH.palette in core.js)

| Role | Colours |
|---|---|
| Grass | `#86b85a` base, `#a9cf72` light, `#5f9445` dark, `#3f7a3a` deep, meadow `#9cc565` |
| Paths | `#e6d3a6` dirt, `#c7ad7c` edge, stones `#d8cdb4` / `#a89c84` |
| Soil | `#8a5a3b`, `#6b4430`, mulch `#7a4e33` |
| Water | `#6db5c8`, deep `#4a8ea8`, highlight `#bfe6ee`, lily `#5f9a4a` |
| Wood | `#9c6b3f`, dark `#6e4527`, light `#c0905e` |
| Roofs | terracotta `#c8553d`, thatch `#d8b25c`, slate `#6b7a8f` |
| Walls | cream `#f3e6c9`, white `#f7f1e3`, timber `#6b4a2f` |
| Honey | `#f4a72b`, light `#ffc94a`, deep `#d9861c`, wax `#f7e2a1` / `#e2c070` |
| Bee | yellow `#f9c22e`, black `#2b2118`, wings `rgba(225,240,255,.55)` |
| Flowers | lavender `#9b7fd1`, poppy `#e8453c`, sunflower `#f6c431`, daisy `#fbfbf3`, cornflower `#4f7fd9`, clover `#e6a6c9`, foxglove `#c06bc6`, rose `#f07fa6`, tulip `#f05a7e`, marigold `#f39a2b`, borage `#5d8de8`, salvia `#7a5bc4`, primrose `#f7e463` |
| UI | panel `rgba(255,250,238,.88)`, ink `#3b2f22`, accent honey `#e89a1e`, hairline `rgba(120,90,40,.18)` |

## Line & detail

* No black outlines. Edges are a darker shade of the fill at low alpha,
  ~0.6–1.2 world units, only where they help definition.
* Detail scales with zoom (`view.lod`): far = simple silhouettes and colour
  masses; near (zoom ≥ 2) = petals, stamens, shingles, bark, hex cells, bee
  stripes/legs/pollen baskets. Use `view.scale` to choose sprite resolution so
  art stays crisp when zoomed in.
* Texture via cheap means: noise-modulated colour patches baked into cached
  canvases, scattered tufts/pebbles/petals, subtle gradients.

## Motion

* Sway: plants and tree canopies sway with `BH.Env.wind` (phase-offset by
  position, low frequency, small amplitude; stronger in storms).
* Bees: smooth curved flight (steering, not straight lines), banking, little
  hover wobbles at flowers, wing blur flicker, altitude bobbing, landing &
  take-off arcs at the hive entrance.
* Water: slow shimmer/ripples; rain rings when raining.
* Use `view.time` for animation (frozen when paused), never `Date.now()`.

## UI look

Cream glass cards with soft shadows, rounded 14–18 px corners, honey accents,
friendly rounded type (`ui-rounded`, `Nunito`, system fallbacks), small
hand-drawn-feeling inline SVG icons. Calm hierarchy: big numbers for the hero
stats, small caps labels. Panels collapsible; never cover the hive by default
on a 1440×900 screen. Works on touch.
