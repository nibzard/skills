---
name: antinote
description: Send text to Antinote on macOS. Use when the user asks for a note in Antinote, or has established Antinote as their scratchpad.
---

# Antinote

Antinote is a macOS scratchpad for short-lived notes. It has no CLI. The bundled script drives it through `antinote://` URLs and handles the percent-encoding.

If the user asks for "a note" and has not named an app, ask which one. Do not use Antinote for Obsidian, Notion, or Apple Notes requests.

## Send content

Run `scripts/antinote.sh` from this skill's directory:

```bash
antinote.sh create "list: Today
Ship the release
Reply to Ana"
some-command | antinote.sh create     # from stdin
antinote.sh create --file tasks.md
antinote.sh append "one more thing"   # changes the note that is open now
antinote.sh overwrite "new content"   # replaces the note that is open now
```

Run it with `-h` for `pin`, `search`, `promote`, `reload`, and `hotkey`.

`append`, `overwrite`, and `pin` act on whichever note is open, and the script cannot read that note first. Use `overwrite` only when the user asks to replace the open note.

## Format content for Antinote

- Antinote does not render `- [ ]`. For a checklist, put `list` or `list: Title` on the first line. Each later line becomes an item.
- The first line is the note's preview. There is no title parameter.
- Headings, bold, italic, strikethrough, and backticks render. A line that starts with `//` is a comment.
- Other first-line keywords: `math`, `sum`, `avg`, `count`, `code: py`, `timer 5: Laundry`, `paste`.

Read `references/antinote-reference.md` for math operators, currencies, units, and settings.
