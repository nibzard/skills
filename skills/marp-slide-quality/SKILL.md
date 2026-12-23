---
name: marp-slide-quality
description: Check and improve Marp slide decks with SlideGauge. Use when the user asks to review, score, or fix a Marp presentation.
---

# Marp slide quality

SlideGauge scores each slide from 0 to 100 and lists the rules that it breaks. The default pass mark is 70.

```bash
SG="uvx --from git+https://github.com/nibzard/SlideGauge slidegauge"
$SG deck.md --text                 # one line per slide, then a summary
$SG deck.md --json                 # full diagnostics and metrics
$SG deck.md --text --threshold 80  # stricter pass mark
```

## Workflow

1. Score the deck and note the failing slides.
2. Fix the failing slides. If the user asked only for a review, report the findings and stop.
3. Score the deck again and report the change.

## Fix the slide, not the score

- Too many bullets or lines: cut or merge points first. Split the slide only if each half makes its own point.
- Missing title: write a title that states the slide's message.
- Missing alt text: describe what the image shows. Look at the image first.
- Long code: keep the lines that make the point, and link to the rest.
- Content too short: this is often correct for a title, quote, or image slide. Leave it, and say so.

Keep the author's facts, order, and voice. Ask before you remove content that is not repeated elsewhere in the deck.

For visual problems that the score cannot show, render the deck with `npx @marp-team/marp-cli deck.md --images png` and look at the slides.
