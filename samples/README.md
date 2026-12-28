# Samples

| Sample | Use it to |
|---|---|
| [prompts.md](prompts.md) | Copy a prompt and fill in the blanks |
| [company-brief.md](company-brief.md) | Give Claude what it needs for a 3D site |
| [videos/storyboards.md](videos/storyboards.md) | Start a custom film with a timed script |
| [launch-film/](launch-film/README.md) | Render and copy a finished 30-second film, with all its code |
| [videos/launch.json](videos/launch.json) | Render a draft video now, no model needed |

Fieldnote, used in the generic samples, is an invented company.

Render the draft video after `npm ci`:

```sh
npm run render -- samples/videos/launch.json --preview
```
