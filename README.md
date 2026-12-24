# Skills

Agent skills that I use with Claude Code and Codex.

| Skill | What it does |
|---|---|
| [antinote](skills/antinote/) | Send text to Antinote on macOS |
| [brand-illustrator](skills/brand-illustrator/) | Generate line art with one accent color through the Gemini API |
| [dataforseo](skills/dataforseo/) | Query the DataForSEO API, with cost checks |
| [git-codebook](skills/git-codebook/) | Record why a commit was made in `git notes` |
| [git-xray](skills/git-xray/) | Map the history of an unfamiliar Git repository |
| [innovation-lab](skills/innovation-lab/) | Find product opportunities and try to kill them |
| [marimo](skills/marimo/) | Create, edit, and convert marimo notebooks |
| [marp-slide-quality](skills/marp-slide-quality/) | Score and fix Marp slide decks |
| [pentest-toolkit](skills/pentest-toolkit/) | Run authorized security tests on web applications |
| [pi-gondolin-experiments](skills/pi-gondolin-experiments/) | Run controlled agent experiments with Pi and Gondolin |
| [release-runbook](skills/release-runbook/) | Prepare or publish a software release |
| [search-console](skills/search-console/) | Read Google Search Console data for sites that you own |
| [shortener](skills/shortener/) | Shorten noisy URLs with a private link shortener (needs a personal client) |
| [tmux](skills/tmux/) | Drive interactive terminal programs |
| [use-codex](skills/use-codex/) | Delegate a task to the Codex CLI |
| [use-zai](skills/use-zai/) | Delegate a task to Z.ai GLM models (needs a personal wrapper) |
| [yt-transcript](skills/yt-transcript/) | Fetch the transcript of a YouTube video |

## Install

### Claude Code

```text
/plugin marketplace add nibzard/skills
/plugin install yt-transcript@skills
```

### Codex and other agents

Clone the repository and link the skills that you want. Codex reads `~/.agents/skills`. Claude Code reads `~/.claude/skills`.

```bash
git clone https://github.com/nibzard/skills ~/skills
mkdir -p ~/.agents/skills ~/.claude/skills
ln -s ~/skills/skills/yt-transcript ~/.agents/skills/yt-transcript
ln -s ~/.agents/skills/yt-transcript ~/.claude/skills/yt-transcript
```

To update every linked skill, run `git -C ~/skills pull`.

## Contribute

This is a personal collection. Fixes are welcome. Read [CLAUDE.md](CLAUDE.md) for the rules, and open an issue before you propose a new skill.

## License

MIT. See [LICENSE](LICENSE). A skill can include files with their own license.
