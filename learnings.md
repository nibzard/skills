# Learnings

## 2026-11-18: review of skills

- Keep one maintained source for each skill. This repository has eight duplicated entry-point pairs, five of which differ.
- Current Claude documentation supports root-level skills. Missing nested trees alone do not prove installation failure.
- `allowed-tools` pre-approves tools; it does not limit the available tool set. Skill bodies load on invocation.
- Release fixtures reproduce an early exit when incrementing a zero version component and unintended dependency version changes in Cargo files.
- Measure task success and automatic selection separately. Compare current and reduced instructions against a no-skill baseline.
- Research sources, limits, review evidence, and proposed work: [Skills review](notes/2026-11-18-skills-review.md).

## 2026-12-23: skill installation

- This repository is the source for shared skills. Each machine links to a clone; do not keep separate copies.
- The link chain is `~/.claude/skills/<name>` to `~/.agents/skills/<name>` to `<clone>/skills/<name>`. Codex reads `~/.agents/skills` directly.
- `skills-setup` in the dotfiles repository clones this repository and creates the links.

## 2026-12-23: skill content

- Run every documented command. The older skills described options, a repository, and files that did not exist.
- Keep descriptions short and bodies limited to what a capable model does not know. Sources: [Skills modernization](notes/2026-12-23-skills-modernization.md).

## 2026-12-23: repository cleanup

- `+refs/notes/*:refs/notes/*` as a fetch setting deletes notes that are not pushed. `git-codebook` recommended it. Fetch into `refs/notes-remote/*` and merge with `union`.
- `git notes merge -s cat_sort_uniq` sorts lines, which breaks structured notes.
- Model names in scripts expire. `brand-illustrator` used a Gemini preview model that Google shut down on 2026-06-25.
- A marketplace entry does not need a `plugin.json` in the skill. Without a version, Claude Code uses the commit.
- Check that a skill is really used before you remove it. `innovation-lab` looked generic, but five recent sessions used it.
- Codex CLI 0.179.0 gives the model skill names and paths, without descriptions. `codex debug prompt-input` shows this with an empty configuration too. A skill that must run without a request, such as `git-codebook`, needs a rule in the global instructions for Codex.

## 2026-12-23: Search Console

- `search-console` uses the official API with OAuth. Search Console rejects new service accounts with "email not found", which is a fault at Google. Google's MCP endpoint is live but undocumented.
- Data from Google's AI features needs `"scope": "generativeAi"` in the query. It is part of the overall numbers, so do not add the two.
- Sources and open questions: [Search Console access](notes/2026-12-23-search-console.md).

## 2026-12-24: git notes and mirrors

- A push mirror can drop `refs/notes/*`. Eight mirrored repositories had the same `main` on both hosts, but no notes on the mirror. A mirror is not a backup of notes.
