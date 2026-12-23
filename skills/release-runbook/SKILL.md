---
name: release-runbook
description: Prepare or publish a software release, including version changes, tags, release notes, and Homebrew formulas. A request to bump a version or prepare a release does not authorize publication.
---

# Release runbook

Do the part of the release that the user asked for: a version edit, a local tag, preparation, or publication. When the user has authorized publication, finish it without asking again. Otherwise stop before the first push and say what remains.

The project's own release instructions and tools take priority over this skill.

## Prepare

1. Check the branch, remote, working tree, release documents, and existing tags. Leave unrelated edits alone.
2. Choose the version. Update every place that holds it, including lockfiles.
3. Run the project's checks against the final version. Report any check that you skip.
4. Write notes from the changes since the previous tag. Say what users get and what breaks.

## Publish

Order matters here, because a published tag is hard to take back.

1. Commit only the release changes, using the project's message rules.
2. Tag the commit that you tested. Push the branch and the tag together.
3. Create the release on the project's host. Check `git remote -v` first, because not every project uses GitHub.
4. Confirm that the release and its files exist.
5. If there is a Homebrew formula, update it after the tag is public. Compute the checksum from the downloaded archive.

If a step fails, stop before the next remote action. Report what is done, what remains, and the error. Before you retry, inspect the existing tags and releases. Do not move or delete a published tag.

## Helper

`scripts/release.sh` handles repositories with one version in `package.json`, `pyproject.toml`, `Cargo.toml`, or `VERSION`. It needs Python 3.11 or later. Run it from the root of the target repository.

```bash
release.sh --patch --dry-run           # print the plan, change nothing
release.sh --version 1.4.0             # update files, run tests, write notes
release.sh --version 1.4.0 --publish   # commit, tag, push, create a GitHub release
```

- Without `--publish`, it does not commit, tag, or push.
- `--publish` needs a clean tree. Commit the prepared changes first.
- `--publish` creates the release with `gh`. For another host, prepare with the helper and publish by hand.
- For Cargo projects with a lockfile, change the version with the project's tool first.
- Use `--test-command`, `--build-command`, and `--asset` for anything that it does not detect. Run `release.sh --help` for the rest.
