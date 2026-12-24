---
name: git-codebook
description: Record why a commit was made in `git notes`, and read those notes back. Use after each commit you make, unless the user opts out, and when the user asks about ADRs, design rationale, commit context, or git notes.
---

# Git codebook

Attach the reasoning behind a commit to the commit itself. Write only what the commit message and the diff do not say: rejected alternatives, outside constraints, evidence, gotchas, and unfinished work.

## Choose a namespace

| Namespace | Content |
|---|---|
| `context` | Background, constraints, gotchas. The default. |
| `design` | A choice between approaches, and why the others lost |
| `adr` | A decision that later work must follow: status, context, decision, alternatives, consequences |
| `review` | Review findings and verdict |
| `todo` | Work that this commit leaves open |

One commit can have notes in several namespaces. Most commits need one.

## Write a note

After a commit, add a note without being asked. Match its length to the change: one line for a routine change, short sections for a decision. Do not repeat the commit message, and do not invent alternatives or evidence. If you do not know why a choice was made, leave it out or ask.

```bash
git notes --ref=design add -F - HEAD <<'EOF'
# Design: retry payment calls

Why: the payments API returns 429 and 503 under load.
Chosen: exponential backoff with jitter, three attempts at most.
Rejected: a queue. It hides failures from the caller, who must see them.
Gotcha: other 4xx responses are caller errors, so they are not retried.
EOF
```

- `add` fails if the commit already has a note in that namespace. Use `append` to extend it. Use `add -f` only to replace a note that you wrote.
- Notes are pushed to the remote and can become public if the host or a mirror exposes them. Keep out secrets, private data, and transcript text.

## Read notes

Before you change code whose purpose is unclear, read the notes on the commits that shaped it.

```bash
git log -5 --notes='*' -- path/to/file              # every namespace
git log --notes=adr --format='%h %s%n%N' -20        # one namespace
git notes --ref=todo list                           # note ID, commit ID
```

Notes describe the code at the time of the commit. Check them against the current code.

## Share notes

A normal `git push` does not send notes. When the user asks you to push commits, push their notes too:

```bash
git push origin 'refs/notes/*'
```

Push notes to the primary host. A read-only mirror may not carry them, so do not expect them there, and do not push them to the mirror yourself.

To get notes from the remote, fetch them into a separate place and merge:

```bash
git fetch origin '+refs/notes/*:refs/notes-remote/*'
git notes --ref=context merge -s union refs/notes-remote/context
```

Repeat the merge for each namespace. Do the same when the remote rejects a push of notes, then push again. Never force the push. When both sides changed the same note, the merge keeps both texts in full, so remove the repeated part with `git notes --ref=<namespace> edit`.

Do not use `+refs/notes/*:refs/notes/*` as a fetch setting. Each `git fetch` then replaces local notes, and notes that you have not pushed are lost. Do not merge with `cat_sort_uniq`, because it sorts the lines of a note.

## Keep notes through a rebase

Git drops notes from commits that you amend or rebase, unless the repository has this setting:

```bash
git config notes.rewriteRef 'refs/notes/*'
```

Set it before you rewrite commits that have notes. A squash merge on the server does not keep notes, so add a note to the new commit.
