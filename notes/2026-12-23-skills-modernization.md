# Skills modernization

Research date: 2026-12-23. Scope: the 13 skills in this repository. Ten were rewritten.

## Guidance

- [Anthropic, skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices): add only context that Claude does not have. Give exact steps for fragile operations and freedom elsewhere. For Opus, check that a skill does not over-explain. The page also says that Claude needs no "writing skills" skill to write one.
- [Anthropic, prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices): soften CRITICAL and MUST wording, because newer models trigger too often on it. Prefer general instructions over prescriptive steps.
- [Anthropic, prompting Claude Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6): keep prompts that work on Opus 5.5. Change them only for observed behavior.
- [OpenAI, rethinking skills and prompts for GPT-6 Astra](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra): keep descriptions as short as possible, trim rigid recipes, drop routine testing prompts, and define when the work is done.
- [OpenAI, build skills](https://learn.chatgpt.com/docs/build-skills): Codex reads `~/.agents/skills`, follows symlinks, and limits the skill list to 2% of the context window by default.

## Defects found in the previous versions

- `marp-slide-quality`: the SlideGauge URL returned 404, and the `analyze` subcommand, `--slides`, and `--verbose` do not exist.
- `release-runbook`: documented `--interactive` and other options that the helper does not have.
- `pentest-toolkit`: seven scripts treated `--help` as a target or input. The documented pipeline passed the wrong files between scripts.
- `marimo`: used an unsupported `title` option and cited issue numbers and benchmarks without sources.
- `yt-transcript`: hid the reason for a failed fetch and supported only English transcripts.
- `tmux`: the skill name did not match its directory.
- `claude-thread-publisher`: does not work with the current session format. The locator finds no session, and the renderer reads each message as empty. Removed.

## Removed

- `claude-thread-publisher`: broken, and it uploads whole transcripts, which can contain secrets.
- `skill-creator`: Claude Code and Codex provide a skill with the same name. The content rules are now in `CLAUDE.md`.

## Not changed

- `pi-gondolin-experiments` is already concise.
- `dataforseo` stays identical to the recorded Mac copy until the two are compared.

## Verification and open questions

Every documented command was run against local fixtures, except Antinote on macOS, image generation with an API key, and release publication.

No comparison of model results with the old and new skills was made. Selection accuracy and result quality are open questions.
