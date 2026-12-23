---
name: tmux
description: Run and test interactive terminal programs through tmux. Use when a program needs a real terminal, key presses, or a screen capture.
---

# Drive a terminal program with tmux

`scripts/tmuxctl.sh` in this skill's directory runs one session on its own socket, so it does not touch the user's tmux sessions. Run it from the project's root directory.

```bash
tmuxctl.sh run ./bin/mycli       # start the session if needed, then type the command
tmuxctl.sh keys Down Down C-m    # send keys, using tmux key names
tmuxctl.sh capture               # print the visible screen
tmuxctl.sh stop                  # send Ctrl+C twice
tmuxctl.sh kill                  # end the session
```

- The screen updates after the key press. Before you judge a capture, wait for the text that you expect, and capture again if it is not there yet.
- To send literal text that matches a key name, add `-l`: `tmuxctl.sh keys -l "Enter"`.
- The socket is in `.tmp/` in the current directory. Keep it out of commits.
- To run two sessions, set `TMUX_AGENT_SESSION` to a different name for each one.
- To test another terminal size, run `tmux -S .tmp/tmux-agent.sock resize-window -t agent-cli -x 80 -y 24`.

End the session when you finish, unless the user wants it to stay open.
