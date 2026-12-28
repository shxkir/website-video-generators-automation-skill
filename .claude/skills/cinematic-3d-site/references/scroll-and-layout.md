# Scroll, layout and pages

## One number

`world.u` runs from 0 to 8. Its whole part is the scene; the fraction is how
far through that scene's section the reader has scrolled. `useJourney` reads it
from where the sections really are, so text that wraps to three lines on a phone
cannot drift out of step with the camera.

Everything else is a function of `u`: the camera and the light
(`src/world/journey.ts`), what the world is doing (`src/world/beats.ts`), and
the page's own fades (`--in`, `--out` and `--p` on each section). Nothing
accumulates, so scrolling back plays it backwards exactly.

`beats.ts` is shared by the page and the world. When the page shows a count and
the world shows the people counted, both must read the same function.

## Anatomy of a scene

```tsx
<Scene id="gate" tall={3.4} label="gate-h" turns=".5">
  heading, paragraph, link
</Scene>
```

- `Scene` is in `src/pages/HomePage.tsx`. The section is tall and the panel
  inside it is pinned; `tall` is how many window heights the scene lasts.
- `turns` lists the places, 0 to 1, where one block of copy gives way to the
  next. The section gets `data-beat="0"`, then `"1"`.
- `flow` marks the one section that reads like an ordinary page, with the world
  dimmed behind it.
- `Pin` is a label tied to a point in the world. It is decoration: whatever it
  says must also be in the copy, because pins do not exist without WebGL.

Pinning only happens on screens at least 541px tall with motion allowed
(`PINNED` in `src/world/scroll.ts`). Everywhere else the same markup is a plain
page with a still beside each scene.

## House lights

There is one ground colour. `setLights(v)` fades the canvas over it, from 0 to
1. The lights go down for the part that reads like a page, come up for the
finale, and go down again as the footer arrives. At 0 the canvas is not drawn at
all, which also saves the battery.

Do not slide an opaque panel over the canvas instead. There will be an edge, and
someone will stop scrolling exactly on it.

## The grid

Sixteen columns inside one page edge (`--edge`), 24px gutters.

- Text starts on column 1, 7 or 12. Nothing else.
- Headings on 1, the thing they are about on 7, a third voice on 12.
- Rows are separated by a hairline and space. No cards, no boxes, no shadows.
- The header logo, the first heading and the footer logo share one left edge.

`npm run check -- pages` measures this on every page and names what is off.

## Inner pages

`PAGES` in `content.ts` is a list of pages made from bands. A band is a heading
in the left columns and, on column 7, one of `rows`, `tiles`, `steps`, `points`
or `faq`. Add a page by adding an entry; the router, the menu, the page
title and the prerendered HTML all read the same list.

Every page opens on its own standing view of the world (`vantageFor`) and
closes with the crowd becoming the logo, then the footer. That repetition is
what makes forty pages feel like one place.

## Forms

The contact form posts JSON to `VITE_FORM_ENDPOINT`. Until that is set it says
it is not connected, and it only says "sent" when the server has said so. Keep
that. When rebuilding an existing site, keep its field names, endpoints and
tracking, and never submit a test to a live address.

## Always true

- Every heading, link and field works from the keyboard, and focusing something
  in a scene that has not faded in brings it into view.
- One `h1` a page. Text contrast at least 4.5:1, measured over the picture.
- `prefers-reduced-motion` gets one still frame per scene and no fades.
- HTML is prerendered, so the words are there before any script.
