---
name: use-codex
description: Delegate a task to the OpenAI Codex CLI, or get its independent opinion. Use when the user asks for Codex, a Codex review, or a comparison of Codex and Claude.
---

# Use Codex

Codex is a capable peer with no knowledge of this conversation. Give it the goal, the relevant paths, the limits, and the result you want. Let it decide how to work.

```bash
cat <<'EOF' | codex exec --yolo --skip-git-repo-check -C <dir> -o /tmp/codex-<name>.txt -
<prompt>
EOF
```

- `--yolo` turns off the sandbox and the approval prompts. Codex can then change anything that you can. For a review or an opinion, use `-s read-only` instead.
- Do not set a model or a reasoning effort unless the user asks. Codex uses the user's defaults.
- Keep the heredoc quoted (`<<'EOF'`). To include earlier output, pipe the file in.
- Read the result from the `-o` file. A run can take minutes, so run it in the background.
- Run independent tasks at the same time with separate `-o` files. Give tasks that edit the same repository separate worktrees.

For an opinion, do not reveal your own conclusion first. Verify the claims that matter. Then tell the user where you agree, where you disagree, and what you checked.
