#!/usr/bin/env python3
# /// script
# requires-python = ">=3.9"
# dependencies = ["youtube-transcript-api>=1.0"]
# ///
"""
Fetch YouTube transcripts and write them to stdout or a file.

Usage:
  uv run get_transcript.py <url>                           # Output to stdout
  uv run get_transcript.py <url> --output transcript.txt   # Save to file
  uv run get_transcript.py <url1> <url2>                   # Multiple URLs
"""

import argparse
import re
import sys
from youtube_transcript_api import NoTranscriptFound, YouTubeTranscriptApi


def extract_video_id(url):
    """Extract YouTube video ID from various URL formats."""
    url = url.strip()

    patterns = [
        r'(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/(?:embed|shorts|live)/)([a-zA-Z0-9_-]{11})',
        r'youtube\.com/watch\?.*v=([a-zA-Z0-9_-]{11})',
    ]

    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)

    # If it's already just a video ID
    if re.match(r'^[a-zA-Z0-9_-]{11}$', url):
        return url

    return None


def get_transcript(video_id):
    """Fetch one transcript: English if available, else the first language listed."""
    api = YouTubeTranscriptApi()
    try:
        fetched = api.fetch(video_id)
    except NoTranscriptFound:
        fetched = next(iter(api.list(video_id))).fetch()
    return fetched.snippets, {
        "language": fetched.language,
        "language_code": fetched.language_code,
    }


def format_transcript(snippets, include_timestamps=True):
    """Format transcript for output."""
    lines = []
    for snippet in snippets:
        if include_timestamps:
            lines.append(f"{snippet.start:.2f}  {snippet.text}")
        else:
            lines.append(snippet.text)
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(
        description="Fetch YouTube transcripts"
    )
    parser.add_argument("urls", nargs="+", help="YouTube video URL(s)")
    parser.add_argument(
        "-o", "--output", help="Output file (default: stdout)"
    )
    parser.add_argument(
        "--no-timestamps", action="store_true",
        help="Exclude timestamps from output"
    )

    args = parser.parse_args()

    all_transcripts = []

    for url in args.urls:
        video_id = extract_video_id(url)

        if not video_id:
            print(f"Error: Invalid YouTube URL: {url}", file=sys.stderr)
            continue

        try:
            snippets, metadata = get_transcript(video_id)
        except Exception as error:
            reason = " ".join(str(error).split())[:400]
            print(f"Error: {url}: {type(error).__name__}: {reason}", file=sys.stderr)
            continue

        formatted = format_transcript(snippets, not args.no_timestamps)
        header = (
            f"# Transcript for {url}\n"
            f"# Video ID: {video_id}\n"
            f"# Language: {metadata['language']} ({metadata['language_code']})\n"
            f"# Snippets: {len(snippets)}\n"
        )
        all_transcripts.append(f"{header}\n{formatted}")

    if not all_transcripts:
        print("Error: No transcripts could be fetched.", file=sys.stderr)
        sys.exit(1)

    output = "\n\n---\n\n".join(all_transcripts)

    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(output)
        print(f"Transcript(s) saved to: {args.output}")
    else:
        print(output)


if __name__ == "__main__":
    main()
