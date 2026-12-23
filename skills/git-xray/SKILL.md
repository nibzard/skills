---
name: git-xray
description: Map Git history to orient in an unfamiliar repository or for due diligence. Use for newly inherited, acquired, or external repositories, not for routine work in familiar projects.
---

# Git X-Ray

Use commit history to decide where to look first in a repository that the user does not know. The output is a set of leads to check, not a verdict on the code or the team.

## Collect

Check the repository's age and size first. If it is younger than a year, drop `--since`. In a monorepo, add `-- <path>` for the area of interest. In a shallow clone, say that the history is incomplete.

```bash
# Files that change most
git log --format= --name-only --since="1 year ago" | sort | uniq -c | sort -nr | head -20
# Contributors: all time, then recent
git shortlog -sn --no-merges HEAD
git shortlog -sn --no-merges --since="6 months ago" HEAD
# Files that appear in fix commits
git log -i -E --grep="fix|bug|broken" --name-only --format= | sort | uniq -c | sort -nr | head -20
# Commits per month
git log --format=%ad --date=format:%Y-%m | sort | uniq -c
# Reverts and hotfixes
git log --oneline -i -E --grep="revert|hotfix|emergency|rollback" --since="1 year ago"
```

Ignore lockfiles, generated files, changelogs, and vendored code.

## Interpret

- A file on both the change list and the fix list is the strongest lead. Read its recent commits before you call it a problem.
- Squash merges, bots, and people with two identities distort contributor counts.
- Fix counts depend on commit message habits. If the messages are vague, say that this signal is weak.
- A drop in commits can mean maturity, a reorganization, or a move to another repository.

Separate what the history shows from what you infer.

## Report

Lead with the two or three findings that matter most for the user's goal. Support them with counts. End with a reading order: which files to open first, and why. For due diligence, add the concentration of knowledge and the questions to ask the team.

The method follows [Git commands before reading code](https://piechowski.io/post/git-commands-before-reading-code/) by Ally Piechowski.
