---
name: brand-illustrator
description: Generate Builder Methods line art illustrations with one accent color. Use for on-brand icons, blog headers, thumbnails, and course or social graphics.
---

# Builder Methods illustrations

Produce hand-drawn ink line art on a warm off-white background with one accent color.

## Inputs

Take these from the request. Ask one combined question only for what you cannot infer.

| Input | Values | Default |
|---|---|---|
| Idea | The core idea of the content, or the article itself | Required |
| Type | `icon` (1 object), `scene` (2-4 objects), `periphery` (1-3 edge objects) | `scene` |
| Accent | `coral`, `teal`, `indigo`, `amber` | `coral` |
| Size | Width and height in pixels | icon 512x512, scene 1200x630, periphery 500x500 |

## Concept

Propose three concepts that differ in object, metaphor, or mood, and let the user choose. Skip this step if the user already described the image or asked you to choose.

- `references/idea-mapping.md`: how to connect an idea to objects.
- `references/visual-world.md`: what belongs in the Builder Methods world.

## Generate

Run `scripts/generate.py` from this skill's directory. It needs `GEMINI_API_KEY` and adds the style rules to your prompt.

```bash
uv run --with google-genai scripts/generate.py \
  --prompt "A worn leather notebook open to handwritten wireframe sketches" \
  --color coral --type scene --width 1200 --height 630 \
  --output illustration-v1.png
```

The script writes a metadata JSON file next to the image. Without an API key, it writes the prompt instead of an image, so confirm that the image exists.

## Accept or retry

Look at the result before you deliver it. Regenerate if any of these fail:

- One accent color covers about 20-30% of the image. The rest is off-white with black lines.
- No photorealism, 3D, gradients, logos, or recognizable people.
- A few cues suggest the setting. A scene leaves empty space for a headline.

See `references/style.md` for rendering rules, `references/colors.md` for hex values, and `references/prompts.md` for prompts that work.
