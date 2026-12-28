---
name: cinematic-3d-rebuild
description: "Rebuild an existing website as a cinematic 3D site without losing what it already does: every page and claim, its forms and backend, cookie consent, analytics, headers, redirects and link previews. Use when someone already has a live site and asks for it in 3D, redesigned, or rebuilt with the cinematic 3D starter."
---

# Rebuild a live site in 3D

Use `cinematic-3d-site` for the world, brand and scenes. This skill covers
moving an existing site into it. Its scripts are in `scripts/`; copy them into
the new site's `tools/` and `tools/qa/`.

## 1. Find the real source

- Compare the live sitemap with each local copy of the site. A missing page or
  asset means the copy is stale. Check every remote, not only `origin`.
- Export the current commit to a scratch folder and read from that. Leave the
  website repo unchanged.
- List pages, forms and their field names, endpoints, cookie and analytics code,
  host headers, redirects, environment variables and any build guards.

## 2. Make the site

Make a new folder with `cinematic-3d-site`'s `new-site.mjs`. Write the eight
scenes as eight sentences in the site's own words, and show them.

## 3. Keep every page

```bash
python3 tools/import-pages.py https://www.example.com src/pages.json product pricing privacy terms
```

Text is copied, not rewritten. Read the output: accordions that are closed,
filtered lists and card grids often import badly, so take those from the
site's data files. Legal pages must describe the new build: fonts, cookies,
analytics and third parties may differ.

Never invent features, numbers, customers or quotes. Label example people and
sites as examples. Run the old site's claim or copy guards on the new one.

## 4. Keep what the site does

- **Forms:** same endpoints, field names, honeypot and lead source. Say "sent"
  only when the server does. Port the `api/` functions and `.env.example`,
  never `.env`.
- **Consent and analytics:** port them. Nothing optional loads before a choice,
  and withdrawing removes the cookies.
- **Host:** port headers and redirects, then tighten the security policy to
  what the new build loads.
- **Search and sharing:** canonical links, Open Graph tags, image, structured
  data, icons, sitemap.
- **Media:** use the real product film. The starter's sample film shows the
  invented company, so delete it.

## 5. Look, then check

With `npm run dev`:

```bash
node tools/qa/look.mjs / /pricing          # pictures, desktop and phone, in shots/
node tools/qa/forms.mjs /contact           # success and failure, API faked
npm run check
```

With `npm run build && npm run preview`:

```bash
node tools/qa/live.mjs / /privacy          # under vercel.json's headers
```

Open the pictures. Automated checks passed while the film poster was a black
box and the phone cookie banner covered most of the screen (a `flex-basis`
becomes a height when the banner stacks into a column).

## 6. Hand over

Give a local preview (`node tools/single.mjs preview.html`). Say what was not
tested, such as real email or database writes. Do not push or deploy the site
unless asked.
