# Repository cleanup

Research date: 2026-12-23. This continues [Skills modernization](2026-12-23-skills-modernization.md).

## Added

- `git-codebook`, `innovation-lab`, `use-codex`, and `use-zai` had no copy outside one machine. They were shortened when they moved here.
- `git-codebook` went from 451 lines to about 80. The templates, the post-commit reminder hook, and the setup steps are gone. The default of one note for each commit stays.
- `innovation-lab` went from 232 lines to about 55. The kill round, the four forces, and the brief stay. Its description no longer matches general phrases such as "what if".

## Fixed

- `brand-illustrator` uses `gemini-3-pro-image`. The [Gemini deprecations page](https://ai.google.dev/gemini-api/docs/deprecations) gives 2026-06-25 as the shutdown date of `gemini-3-pro-image-preview` and names this replacement.
- `dataforseo` no longer assumes that OpenSEO skills are installed. The official ones are in [every-app/open-seo](https://github.com/every-app/open-seo) and need its MCP server.

## Removed

- `docs/` and `CONTRIBUTING.md`: 3,311 lines of general tutorials that described skills that do not exist here. `CLAUDE.md` has the rules that still apply.
- The manifest in each skill. `scripts/catalog.py` builds the catalog from the `SKILL.md` files.

## Verification and open questions

- The `git notes` commands ran between two local clones. The Codex and Z.ai commands returned an answer. Three plugins installed from the new catalog with an empty configuration.
- Image generation did not run, because it needs a paid API key. The model name comes from the Gemini documentation.
- No comparison of model results with the old and new skills was made.
