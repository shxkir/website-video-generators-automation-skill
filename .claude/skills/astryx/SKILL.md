---
name: astryx
description: Apply the Astryx design system when a user requests it or the target app already uses Astryx components, templates or themes.
---

# Work with an Astryx project

Look for a project-specific Astryx guide and package versions first. The included React page runs independently. Preserve its stack unless Astryx integration is requested.

1. Check `command -v astryx` and `astryx --help`. If unavailable, check for a project-local CLI and use the project's installation guidance. Do not silently install a global tool or change frameworks.
2. For a full page, ask the CLI for a template recommendation with `astryx build "product landing page with one primary action"`. For a targeted change use `astryx search "button"`, then inspect `astryx component Button` or `astryx docs theming` for the installed version.
3. Scaffold an approved template into a fresh directory using the CLI's template command. Review generated dependencies before integrating. Preserve the user's content, data bindings and accessible names. Prefer the installed theme tokens and component props over guessed variants.
4. For this generator, keep examples/brief.json as the data source, preserve the details anchor, and test reduced motion. Run `npm run build` and `npm test`. Report any unavailable packages or external design assets separately.
