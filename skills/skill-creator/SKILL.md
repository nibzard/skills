---
name: skill-creator
description: Write, review, or shorten an Agent Skill. Use when the user asks to create a skill or improve a SKILL.md file.
---

# Write a skill

A skill earns its place when it tells a capable model something that it does not know or often gets wrong. Leave out general knowledge.

## Find the content

Start from real work: a task that went wrong, a correction that the user repeated, or a command that only this project uses. If you have no such material, ask for two or three example tasks.

Try the task without the skill first. Write down only what was missing.

## Write it

- **Description:** say what the skill does and when to use it, in one or two short sentences. Agents choose from this text alone, and a long list of skills gets truncated. Do not list trigger phrases.
- **Body:** state the goal, the constraints, and what counts as done. Give exact steps only where order or exact commands matter, such as a release or a migration.
- **Facts:** prefer commands, paths, limits, and known failures over advice such as "handle errors properly".
- **Emphasis:** explain a rule's reason instead of writing MUST or CRITICAL.
- **Scripts:** add one when the work must be identical each time. Give it `--help` and clear errors.
- **References:** move detail that only some tasks need into `references/`, linked directly from `SKILL.md`.

Do not tell the model to think hard, to double-check, or to run the tests that it would run anyway.

Set `name` to the directory name: lowercase letters, numbers, and hyphens. Refer to bundled files by their path in the skill's directory, so that the skill works wherever it is installed.

## Check it

1. Run every command in the skill. Untested examples are the most common defect.
2. In a new session, try two requests that need the skill and one similar request that does not.
3. Compare the result with and without the skill. If there is no difference, shorten or delete the skill.
