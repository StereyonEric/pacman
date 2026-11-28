# Bloomhollow Apiary — Art Direction

**One sentence:** a hand-painted storybook map of a summer garden, seen from a
gentle ¾ top-down angle: warm, soft, saturated but never garish, full of tiny
moving life, with honey-gold as the hero colour.

## Feel

* Gouache / watercolour picture book, not flat vector clip-art and not pixel art.
  Shapes are soft and organic: wobbly edges, layered blobs, gentle gradients,
  small highlights. Nothing perfectly geometric unless it is man-made.
* Calm and cosy. Motion is gentle and continuous (sway, shimmer, drifting
  petals, smoke, wing blur), never jittery or frantic, even at 16× speed.
* Readability first: bees must always pop against the garden (bright yellow +
  dark stripes + pale wing blur + a soft ground shadow; zoomed out, flying bees
  twinkle with a small gold glint). Information overlays must stay legible at
  night.
* The apiary is the hero. The home view frames the hive in the middle of the
  free screen area, so everything round it (the ring garden, the nearest beds,
  the landing-board traffic) is what most viewers see.

## Light & shadow

* **Static shading** (painted into sprites) assumes light from the
  **upper-left**: highlights top-left, core shadows bottom-right. Lamp posts
  have a lit left edge, groundcover and hive-ring clumps are lit from the
  upper-left.
* **The sun arcs across the top (north) of the map**, tilted so that even dawn
  and dusk shadows never point up-screen. **Cast shadows fall toward the
  viewer**: down-left in the morning, straight down at noon, down-right in the
  evening. They follow `BH.Env.sun` (`shadowX/Y` offset per unit of height,
  `shadowAlpha`): long at dawn and dusk, large ovals right under the tree
  crowns at noon, gone at night, faint under heavy cloud, fog and rain.
* **Shapes.** Tree crowns cast flattened ground ellipses (height/width 0.62)
  stretched toward the shadow. Props cast the shape enclosing their footprint
  and their top thrown along the shadow. Houses, fences, the wattle, the
  windmill and its turning sails cast their projected shapes.
* **Colour.** A cool, translucent green-black (`#203418`, i.e.
  `rgba(32,52,24,α)`), soft-edged, never pure black. World casters are drawn
  into one mask and laid down once (about 0.3 × `shadowAlpha`), so overlapping
  shadows never double-darken. Plant shadows are lighter (0.24 ×).

## Colour through the day

Grading is a light `multiply` tint plus a glow from the sun's side; the keys
follow sunrise (05:45) and sunset (20:15).

* **Night.** Deep blue multiply (`#1d2a55`, softened so the garden stays
  legible; a little brighter under a full moon). Warm windows (`#ffcf7a`) and
  lamps (`#ffd98f`): each light is a small cream core inside a wide, faint
  amber skirt, so pools on grass read amber, never lime or lemon. Fireflies,
  moonlit water, moths round the lamps.
* **Dawn.** Nautical-twilight blue, then cool first light with a rose glow,
  then a peach sunrise glow that warms the first two hours and fades by
  mid-morning. The very first sunrise has only a few wisps of mist over the
  water.
* **Day.** Neutral and bright, no tint.
* **Golden hour** (from about 18:20). The multiply stays light and only
  slightly warm, because strong warm multiplies turn green grass olive and gold
  mixed into green reads khaki. The gold comes from an `overlay` glow from the
  sun's side, a red-orange with green below 128 (deep gold around 19:20), plus
  an evening `soft-light` honey wash (`rgb(255,150,64)`) that fades across the
  view, so even the apiary view runs warm to cool. The side away from the sun
  gets only 12 % of the glow and a cool blue shade, which keeps its greens
  green.
* **Sunset** (about 20:00). Orange-rose.
* **Dusk** (about 20:35). Lavender-blue light that keeps the greens, with a
  rose afterglow; never brown murk.
* **Blue hour** (about 21:10), then night.
* **Weather.** Grey skies and fog lay one soft colour wash over the scene; fog
  adds an even pale glow. Rain streaks are drawn after the lighting, so they
  are tinted by it: dim blue-grey at night, white in a lightning flash. Storms
  are heavier and darker; lightning is a brief cold white-blue flash with a
  short afterglow.
* **Vignette.** A CSS layer (`#bh-vignette`) above the canvas and below the UI,
  not a canvas pass: gentle by day, deeper at night and in storms, dropped at
  reduced quality. Labels painted on the canvas near the edges sit under it;
  the HTML cards sit above it.

## Palette (BH.palette in core.js)

| Role | Colours |
|---|---|
| Grass | `#86b85a` base, `#a9cf72` light, `#5f9445` dark, `#3f7a3a` deep, meadow `#9cc565` drifting to golden green `#bec668`, moss `#6f9a47` |
| Paths | `#e6d3a6` dirt, `#c7ad7c` edge, stones `#d8cdb4` / `#a89c84` |
| Soil | `#8a5a3b` (lighter, mostly under groundcover), `#6b4430`, mulch `#7a4e33` |
| Water | `#6db5c8`, deep `#4a8ea8`, highlight `#bfe6ee`, lily `#5f9a4a` |
| Wood | `#9c6b3f`, dark `#6e4527`, light `#c0905e` |
| Roofs | terracotta `#c8553d`, thatch `#d8b25c`, slate `#6b7a8f` |
| Walls | cream `#f3e6c9`, white `#f7f1e3`, timber `#6b4a2f` |
| Iron & verdigris (lamps) | iron-green `#4b5a4d`, lit edge `#7d8f7f`, dark edge `#36423a`, verdigris `#5f8f7e` (`#8bb8a5` / `#41675a`) |
| Honey | `#f4a72b`, light `#ffc94a`, deep `#d9861c`, wax `#f7e2a1` / `#e2c070` |
| Hive boxes | pastel paints `#f2d27a`, `#b9d6b1`, `#a9c9e2`, `#f0bfae` |
| Bee | yellow `#f9c22e`, black `#2b2118`, wings `rgba(225,240,255,.55)` |
| Flowers | lavender `#9b7fd1`, poppy `#e8453c`, sunflower `#f6c431`, daisy `#fbfbf3`, cornflower `#4f7fd9`, clover `#e6a6c9`, foxglove `#c06bc6`, rose `#f07fa6`, tulip `#f05a7e`, marigold `#f39a2b`, borage `#5d8de8`, salvia `#7a5bc4`, primrose `#f7e463` |
| Shadow | `#203418` at low alpha |
| Night & lights | night tint `#1d2a55`, windows `#ffcf7a`, lamps `#ffd98f` |
| UI | panel `rgba(255,252,245,.965)` → `rgba(255,247,232,.935)`, ink `#3b2f22`, captions `#75603f`, accent honey `#e89a1e`, hairline `rgba(120,90,40,.18)` |

## The garden, place by place

* **Beds.** Leafy groundcover (low rosettes in dark, mid and light greens, lit
  from the upper-left) fills the bed interiors over a lighter soil
  (`#8a5a3b`), with a few soft soil gaps and a thin rim of soil inside the
  edging. Cultivated beds are dense with fuller garden forms on leafy
  cushions; little bare soil shows at normal zoom.
* **Lavender field.** Each row is a continuous hedge dome whose spikes cover
  the upper face, so a row reads as a purple band. The furrows between rows
  stay visible on purpose, as in a real field.
* **Meadows.** A soft, noise-modulated golden-green tint in the grass, long
  grass tufts (a few curved blades in two tones, with seed heads up close), and
  drifts of four to seven or more plants of one species with grass between.
  Wild patches of long grass break up the open lawns; the hive lawn stays mown.
* **The hive.** Pastel painted boxes on a stand with a red roof, supers stacking
  up as the season goes on. Round the pad's edge stones sits a ring of low
  lavender and catmint clumps (silvery lavender, softer green catmint), with
  gaps where the stepping-stone trails come in. Behind it stands a woven wattle
  windbreak in two wings either side of the north trail, depth-sorted and
  casting shadows. A soft honey-gold glow on the ground in front of the
  entrance follows the landing-board traffic by day.
* **Lamp posts.** Iron-green posts (`#4b5a4d`, a lighter lit edge on the left
  and a darker right edge), tapered on a flared foot, about 28 units tall.
  Cream glass lanterns, faintly warm even by day, in a verdigris (`#5f8f7e`)
  frame and cap. About half carry a hanging flower basket.
* **Roofs.** Odd tiles sit on the tile grid: terracotta ones are scallops, slate
  ones aligned rectangles, both in light and dark variants. Moss is a few small
  cushions low on the roof near the eave, never brown stains.
* **Pines.** Needle sprays slant outward from the trunk on each side, forming
  chevrons along each tier: pale on the lit left, darker on the right. They
  must never read as rain.
* **Walks.** Grass walks are soft-edged bands whose edges wander independently,
  with broken trodden lines, never a hard ring.
* **Birds.** Swallow or gull silhouettes seen from above, soft slate
  (`#4e5260`) at about half opacity, blended toward the sun colour when the sun
  is low, with a faint shadow far below.

## Line & detail

* No black outlines. Edges are a darker shade of the fill at low alpha,
  ~0.6–1.2 world units, only where they help definition.
* Detail scales with zoom (`view.lod`): far = simple silhouettes and colour
  masses; near (zoom ≥ 2) = petals, stamens, shingles, bark, hex cells, bee
  stripes, legs and pollen baskets. Use `view.scale` to choose sprite
  resolution so art stays crisp when zoomed in.
* Texture via cheap means: noise-modulated colour patches baked into cached
  canvases, scattered tufts, pebbles and petals, subtle gradients.
* Reduced quality may drop optional effects (vignette, colour wash, cloud
  shadows, motes, the evening glow, half the rain, sway far away) but keeps
  the painted art itself.

## Motion

* Sway: plants and tree canopies sway with `BH.Env.wind` (phase-offset by
  position, low frequency, small amplitude; stronger in storms). Far away, a
  tree only sways where the motion would show.
* Bees: smooth curved flight (steering, not straight lines), banking, little
  hover wobbles at flowers, wing blur flicker, altitude bobbing, landing and
  take-off arcs at the hive entrance.
* Water: slow shimmer and ripples; rain rings when raining.
* Use `view.time` for animation (frozen when paused, at most 2× real time),
  never `Date.now()`.

## UI look

Cream cards with soft shadows, near-opaque rather than blurred glass (the
canvas behind them changes every frame), rounded 18 / 13 / 10 px corners, honey
accents, friendly rounded type (`ui-rounded`, `Nunito`, system fallbacks), and
small hand-drawn-feeling inline SVG icons. Calm hierarchy: big numbers for the
hero stats, small-caps labels, captions at least 4.5:1 against the cream. The
journal sits collapsed to a one-line ticker and notices dock above it, so
nothing sits on the scene. Panels collapse, the camera frames the hive in the
space they leave free at every layout (wide, medium, phone), and everything
works on touch.
