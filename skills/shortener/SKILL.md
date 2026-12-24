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
- `no token file` means that this machine has no access token yet. `cannot reach` means a DNS or network problem. In both cases, show the original URL and report the error.
- `SHORTENER_BASE` sets the server. `SHORTENER_TOKEN_FILE` sets the path of the token file.
