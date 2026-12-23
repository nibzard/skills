---
name: use-zai
description: Delegate a task to a Z.ai GLM model through the `claude-zai` command, or get its independent opinion. Use when the user asks for Z.ai or GLM, or a comparison of GLM and Claude.
---

# Use Z.ai

`claude-zai` is a personal wrapper that runs Claude Code against the Z.ai GLM models. It loads its own key and settings from `~/.config/claude-zai/settings.json`. If the command is missing, tell the user and stop.

GLM is a capable peer with no knowledge of this conversation. Give it the goal, the relevant paths, the limits, and the result you want. Let it decide how to work.

```bash
cat <<'EOF' | (cd <dir> && claude-zai -p --dangerously-skip-permissions) > /tmp/zai-<name>.txt 2> /tmp/zai-<name>.err
<prompt>
EOF
```

- `--dangerously-skip-permissions` lets GLM change anything that you can. For a review or an opinion, use `--permission-mode plan` instead.
- Do not set a model or an effort unless the user asks. The wrapper sets the user's defaults.
- Keep the heredoc quoted (`<<'EOF'`). To include earlier output, pipe the file in.
- Read the `.err` file only if the exit code is not 0. A warning about disabled claude.ai connectors is normal.
- A run can take minutes, so run it in the background. Each call starts fresh, so repeat the context in a follow-up.
- Run independent tasks at the same time with separate output files. Give tasks that edit the same repository separate worktrees.

For an opinion, do not reveal your own conclusion first. Verify the claims that matter. Then tell the user where you agree, where you disagree, and what you checked.
