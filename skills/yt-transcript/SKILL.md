---
name: yt-transcript
description: Fetch the transcript of a YouTube video. Use when a task needs what is said in a video, such as a summary, quotes, or captions.
---

# YouTube transcripts

Run `scripts/get_transcript.py` from this skill's directory. `uv` installs its one dependency.

```bash
uv run scripts/get_transcript.py "https://youtu.be/VIDEO_ID"
uv run scripts/get_transcript.py URL1 URL2 --output transcripts.txt
uv run scripts/get_transcript.py URL --no-timestamps
```

It accepts watch, short, embed, Shorts, and live URLs, and plain video IDs. Timestamps are in seconds.

- Keep timestamps when the user may want quotes or links. Link to a moment with `https://youtu.be/VIDEO_ID?t=SECONDS`.
- Long videos produce long files. Save them with `--output`, then read the parts that you need.
- Automatic captions contain errors, mostly in names and technical terms. Do not present them as exact quotes without a warning.
- If a fetch fails, the script prints the reason. YouTube often blocks cloud servers. In that case, retrying does not help, so tell the user.
