---
name: shortener
description: Turn a long, opaque, or noisy URL into a short link with the `short` command. Use before you show the user a Tailscale preview or Funnel link, a link with a token or a long query string, or a deep dashboard or log link. Leave readable repository and documentation URLs as they are.
---

# Shorten noisy links

`short` is a personal client for a private link shortener. If the command is missing, show the original URL and say that this machine has no `short` command.

```bash
short <url>              # prints the short link; show it instead of the long URL
short <url> <slug>       # custom slug, for a link that the user will reuse
some-command | short -   # reads the URL from stdin
short --list [n]         # recent links, 20 by default
short --info <slug>      # one link, as JSON
short --delete <slug>
```

- Shorten a URL when it is longer than about 40 characters and its path tells the reader nothing. A short link does not wrap in a terminal, so the user can click it.
- The same URL gives the same slug, so you can run the command again safely.
- Short links open only on the user's private network. For a reader outside it, give the original URL.
- `no token file` means that this machine has no access token yet. Follow the steps below.
- `cannot reach` means a DNS or network problem. Show the original URL and report the error.
- `SHORTENER_BASE` sets the server. `SHORTENER_TOKEN_FILE` sets the path of the token file.

## Get a token

Each machine keeps its token in `~/.secrets/shortener/token`, with mode 600. The user permits you to fetch an existing token for the machine that you run on. Do not print it.

1. Find the user's private `ops` repository, for example in `~/ops` or `~/dev/ops`. If it is absent, clone it from the host that serves this repository's `origin`.
2. Open `runbooks/shortener.md` and go to "Fetch an existing token". It gives the commands and says where the tokens are.
3. Run them. They need an unlocked password store, or SSH access to the token host.
4. Run `short --list 1`. It must finish without an error.

If you have neither, do not look for another way in. Show the user the commands from the runbook, and give the original URL for now. If the machine has no token yet, ask the user before you create one, because that changes the service and restarts it.
