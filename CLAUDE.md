# CLAUDE.md

Agent skills for Claude Code and Codex. The repository is public: GitHub mirrors it from Forgejo. Keep out private hosts, names, and credentials.

## Layout

- `skills/<name>/SKILL.md`: one skill. Its scripts, references, and assets are in the same directory.
- `.claude-plugin/marketplace.json`: the Claude Code catalog. `scripts/catalog.py` generates it. Do not edit it by hand.
- `learnings.md` and `notes/`: findings and their sources.

Machines link to a clone of this repository, so a change on `main` reaches every agent at the next pull. `skills-setup` in the dotfiles repository makes the links.

## Write a skill

- Include only what a capable model does not know: commands, paths, limits, and known failures.
- Write the description as one line: what the skill does and when to use it. Agents see it in every session, so keep it short. Do not list trigger phrases.
- Choose a name that says what the skill does. Codex can list skills by name only.
- State the goal and what counts as done. Give exact steps only where order matters.
- Avoid MUST and CRITICAL. Give the reason for a rule instead.
- Move detail that only some tasks need into a reference file, and say when to read it.
- Refer to bundled files by their path in the skill's directory.
- Do not write for one model or name a model version, unless the skill is about it.
- `allowed-tools` skips permission prompts. It does not block other tools.

## Before you commit

1. Run every command that you added or changed. Say which ones you could not run.
2. Run `python3 scripts/catalog.py`, then `claude plugin validate .`.
3. Add a new skill to the table in `README.md`.

The catalog has no version numbers. Claude Code uses the commit as the version.
