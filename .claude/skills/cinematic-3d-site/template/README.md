# A cinematic 3D site

One world the reader moves through by scrolling, and pages that open and close
in it.

```bash
npm install && npm run brand && npm run dev
```

http://127.0.0.1:5180

| To change | Edit | Then |
|---|---|---|
| Name, logo, colours, typefaces | `brand.json`, `brand/` | `npm run brand`, `npm run stills`, `npm run film` |
| Any word, page, menu or link | `src/content.ts` | |
| The camera and time of day | `src/world/journey.ts` | `npm run stills` |
| What happens when | `src/world/beats.ts` | |
| What stands where | `src/world/site.ts` | `npm run stills` |
| The models | `tools/world/` | see its README |
| Type sizes, spacing, lines | `src/styles/tokens.css` | |
| The home page's structure | `src/pages/HomePage.tsx` | |

`npm run stills`, `film` and `check` need the dev server running, and
`npx playwright install chromium` once. `film` needs ffmpeg. No film? Set `FILM`
to `null` in `content.ts` and the section goes.

## Putting it online

`npm run build` writes `dist/`: one HTML file per page and long-cached assets.
Any static host works. Set `SITE.url` in `content.ts` first; the sitemap and
canonical links use it. Serve `404.html` for paths that do not exist.

The contact form posts JSON (`name`, `email`, `organisation`, `message`) to
`VITE_FORM_ENDPOINT`. Until that is set it says it is not connected.
