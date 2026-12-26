---
name: company-web
description: Use to turn product facts into this repository's responsive React landing page, or customize the current site's content, motion and accessible layout.
---

When using the installed Studio plugin and the user wants the bundled generator outside a checkout, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/init-studio.mjs"` in the workspace, enter the new studio-project directory and run `npm ci`. Reuse an existing generator project when present. Leave the plugin cache unchanged.

# Build the product page

Work from the repository root. Read examples/brief.json, website-automation/main.jsx and website-automation/site.css. Preserve user edits. A brief change also changes the next campaign render. For website-only changes, keep the film copy intact.

1. Identify the audience, action and evidence for each claim. Use an approved HTTPS destination. The first beat becomes the hero, remaining beats become detail articles. Use category for the eyebrow and figure for the illustration label. Set the brand, accent and destination in the brief. Avoid putting credentials or private copy in tracked examples.
2. Use the existing hierarchy. Give the heading space at 360px, keep the CTA visible and test keyboard focus. GSAP owns the entrance. Framer Motion handles detail reveals. Three.js owns the canvas. Avoid driving the same transform twice. Keep the offscreen pause, reduced-motion path, resize observer and disposal code when editing Terrain.
3. Run `npm ci` on a clean checkout and `npm run site` for a local preview. Use `npm run build`, then `npm test` with Chromium installed. Check that the final URL and accessible link name match the intended action without submitting a real request. Inspect a narrow viewport and desktop. Verify page content still works when WebGL is absent.
4. Deliver website-automation/dist and report tested widths and remaining limitations. A local build does not publish a site.
