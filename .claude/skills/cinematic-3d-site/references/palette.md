# Palette, type and light

Everything the look is made of, with the values the starter ships.

## The brand's part

`brand.json` holds two colours. `npm run brand` works out the rest and writes
`src/styles/brand.css`, `src/theme.ts` and `src/world/brandmark.ts`.

| Name | Starter | Used for |
|---|---|---|
| `accent` | `#D6E84A` | The main button, links, small labels, and anything live in the world: gate lines, rings, the active plate |
| `ground` | `#090C0E` | The page, the footer, every scrim, and the dark the world fades to |
| `--accent-hover` | `#E0EE75` | The accent, a quarter of the way to white |
| `--on-accent` | `#171A1C` | Text on the accent, dark or light by contrast |
| `--surface-pop` | `#15181A` | Menus |
| `--shade` | `9, 12, 14` | The ground as channels, for `rgba(var(--shade), .7)` |

Choosing them:

- The accent has to reach 4.5:1 on the ground, because small labels use it. The
  tool warns when it does not. Lift a dark brand colour until it does, and keep
  the original for the logo.
- The ground is never pure black. Tint it slightly towards the shadows of the
  world, or the edge between the two shows.
- Try the accent on wet concrete at dawn and against an orange sunset before
  settling. Pairs known to work:

| Mood | Accent | Ground |
|---|---|---|
| Signal lime | `#D6E84A` | `#090C0E` |
| Ember | `#FF8A4C` | `#0A0D16` |
| Cold sky | `#8FD3FF` | `#0B0A10` |
| Old brass | `#C6A15B` | `#0D0B09` |

## Fixed parts

| Token | Value | Used for |
|---|---|---|
| `--on-ink` | `#F6F5F0` | Headings. A warm white |
| `--on-ink-body` | `#E6E6E1` | Paragraphs |
| `--on-ink-muted` | `#C4C7C5` | Second lines, captions |
| `--on-ink-label` | `#B4B6B2` | The quietest text allowed |
| `--line-soft`, `--line`, `--line-firm` | warm white at .10, .22, .44 | Hairlines. Dividers are lines, never boxes |
| `--raise-1`, `--raise-2` | warm white at .06, .12 | Fields, hover |
| `--held` | `#FFA66B` | Stopped, waiting, not yet |
| `--ok-ink` | `#6FB894` | Done |

A status always has an icon or a word as well as its colour.

## Type

| Role | Face | Setting |
|---|---|---|
| Display | Instrument Sans 600 | `clamp(38px, 5vw, 66px)`, line height 1.03, tracking -0.035em |
| Section heading | Instrument Sans 600 | `clamp(30px, 3.4vw, 48px)`, 1.12, -0.03em |
| Text | IBM Plex Sans 400, 500, 600 | 16 or 17px, 1.6 |
| Data | IBM Plex Mono | 13px, for the clock and nothing else decorative |

All three are open licence and served from the site. For another brand choose
another pair: put the `.woff2` files in `public/fonts`, name them in
`src/styles/fonts.css` and `brand.json`, and set `wordmarkFont` to a `.woff` or
`.ttf` if the logo is made from the name.

## Shape and motion

- The main button is a parallelogram, cut to the same slant as the quotation
  marks. Give another brand another cut, taken from its own logo.
- Corners are 6px or square.
- `cubic-bezier(.16, 1, .3, 1)` for things arriving, 240ms for things answering.

## Light, by time of day

The keyframes in `src/world/journey.ts`. `sunK`, `zenK` and `horK` multiply the
colour, `el` is the sun's height in degrees.

| u | Hour | Sun | Zenith | Horizon | el | sunK | Fog | Wet |
|---|---|---|---|---|---|---|---|---|
| 0.0 | First light | `#FFDDB6` | `#5F7D90` | `#B4C0C6` | 14 | 3.6 | .0064 | .56 |
| 1.4 | Early, close | `#FFE6CB` | `#54697A` | `#8E9AA0` | 20 | 3.0 | .0115 | .56 |
| 2.4 | Morning | `#FFE9CF` | `#6A808E` | `#A3AFB4` | 30 | 3.0 | .0075 | .54 |
| 3.4 | Midday | `#FFF1E0` | `#62788A` | `#97A4AB` | 36 | 2.5 | .0066 | .52 |
| 4.3 | From above | `#FFF4E6` | `#6C818F` | `#9AA6AC` | 38 | 2.1 | .0036 | .50 |
| 5.3 | Overcast | `#D8E2E6` | `#465966` | `#77858C` | 34 | 1.5 | .0085 | .58 |
| 6.4 | Late | `#FFC592` | `#3A4F5F` | `#7F7F80` | 12 | 2.6 | .0085 | .58 |
| 7.45 | Dusk, crowd | `#FFB88C` | `#46687E` | `#959BA3` | 7 | 2.8 | .0048 | .60 |
| 7.7 | Sunset, logo | `#FFA470` | `#1C4866` | `#8E7468` | 2.4 | 1.9 | .0050 | .72 |

The sky, the fog and the reflections all come from these same three colours,
which is why nothing looks pasted in.

## Materials

Base colours in the Blender scripts, linear.

| Material | Value | Roughness |
|---|---|---|
| Precast concrete | `.34 .335 .325` | .7, with streaks and tie holes |
| Dark steel | `.12 .125 .13` | .4 |
| Brushed metal | `.34 .35 .36` | .4 |
| Cone orange | `.75 .20 .03` | .5 |
| Warm lamp | `1 .84 .62` at 22 | emitting |

In the shaders, a stopped lane is `vec3(1.0, 0.30, 0.05)` and amber in the page
is `--held`. Tone mapping is Khronos PBR neutral, because it leaves the brand
colour the colour it was.
