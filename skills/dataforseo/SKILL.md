---
name: dataforseo
description: Call the DataForSEO API v3 directly with the account's own credentials through scripts/dfs.mjs. Use when the user asks for raw DataForSEO data, an endpoint the OpenSEO tools do not expose, or a DataForSEO balance or cost check. If OpenSEO skills are installed, prefer them for SEO audits, keyword research, and competitor analysis.
---

# DataForSEO

A general-purpose toolkit for SEO data work on **any website** through the [DataForSEO API v3](https://docs.dataforseo.com/v3/). One thin script (`scripts/dfs.mjs`) handles auth, the request envelope, error decoding, cost reporting, and async-task polling. You handle payloads, judgment, and the report.

Site-specific recurring programs (fixed keyword sets, month-over-month deltas) belong in their own project skill. This one is for ad-hoc work on any domain.

For a site that the user owns, get clicks, impressions, average position, and index status from the `search-console` skill first. That data is free and comes from Google. Use DataForSEO for volume, difficulty, backlinks, and competitors.

## Always start here

1. **Check the balance** (free):
   ```bash
   node ~/.claude/skills/dataforseo/scripts/dfs.mjs balance
   ```
   If the balance is low, say so before spending anything.
2. **Agree the market** with the user: country and language. Defaults: US (`location_code: 2840`) and English (`language_code: "en"`). Ask when the site clearly targets another market.
3. **Estimate the cost** of the planned calls (see Cost discipline). Get approval when needed.

## The wrapper

```bash
DFS="node ~/.claude/skills/dataforseo/scripts/dfs.mjs"

$DFS balance                      # account balance + limits (free)

$DFS call /v3/keywords_data/google_ads/search_volume/live \
  '{"keywords":["web scraping","scraping api"],"location_code":2840}'

$DFS call <path> @payload.json    # payload from a file
$DFS call <path> -                # payload from stdin

$DFS run /v3/on_page/task_post @crawl.json --timeout 900
# task_post -> polls tasks_ready every 10s -> fetches task_get -> prints result
```

`call` returns the full JSON response on stdout (pipe or redirect it), and prints the actual call `cost` to stderr after every request. Track those cost lines and report the total spent at the end.

Exit codes: `0` ok · `2` usage · `3` auth/account not verified · `4` balance exhausted · `5` task error or timeout.

## API fundamentals (the 20% you need constantly)

- Base: `https://api.dataforseo.com`. Every request is **POST** with Basic auth. The body is a **JSON array of task objects**: `[{"keyword": "..."}]`. One task per live call.
- **Live endpoints** (`/live/...`) return results in the same request. **Standard endpoints** (`task_post`) queue a task; you collect it later. `dfs.mjs run` does post -> poll `tasks_ready` -> collect. Its default collection is `GET /v3/on_page/summary/{id}` for OnPage; override for SERP batches with `--get "/v3/serp/google/organic/task_get/advanced/{id}"`.
- Some endpoints are **GET-only** (`user_data`, `tasks_ready`, `task_get`, `on_page/summary/{id}`); the wrapper auto-selects the method, so just pass the path.
- **Two status codes per response**: top-level `status_code` and per-task `tasks[0].status_code`. Both must be `20000`. The wrapper checks both.
- Common failures: `40104` account not verified (verify at app.dataforseo.com), `40200` balance exhausted, `40000`-family bad payload (read `status_message`, fix the field).
- Every response carries `cost` (USD this call) and `tasks[0].result` (the data array).
- Endpoint docs: every endpoint has a markdown page at `https://docs.dataforseo.com/v3/<path>.md`. Example: `/v3/keywords_data/google_ads/search_volume/live` -> `https://docs.dataforseo.com/v3/keywords_data/google_ads/search_volume/live.md`. **Fetch the endpoint's doc before you guess a payload field.**
- Endpoint index: `https://docs.dataforseo.com/v3/llms.txt` lists every endpoint. Fetch it when you need something outside the catalog below.

## Cost discipline

The account balance is real money. Rules:

- **Auto-run only what costs under $0.50 total** (per operation, not per call).
- **Above $0.50, quote the estimate and ask the user** before running.
- **Probe-calibrate**: the docs do not inline prices. To price an endpoint, run it once with the smallest possible payload, read the `cost` line the wrapper prints, multiply out. Sample prices from earlier probes are in `references/endpoints.md`.
- Report the **total spent and remaining balance** at the end of every run.
- Rate limits: Google Ads live endpoints max 12 requests/minute; OnPage instant_pages max 20 URLs per request (no more than 5 per domain) and 30 concurrent; a 40501 error means a crawl of that host is already queued.

## Endpoint catalog

Full detail (payloads, response fields, gotchas): `references/endpoints.md`. Playbooks with worked commands: `references/playbooks.md`.

| Category | Path (`/v3/...`) | Use |
|---|---|---|
| Appendix | `appendix/user_data` | balance, limits (free) |
| SERP | `serp/google/organic/live/advanced` | full SERP: rank, features, AI Overview |
| SERP | `serp/google/organic/live/regular` | cheaper, organic results only |
| Keywords | `keywords_data/google_ads/search_volume/live` | volume, CPC, competition, 12-mo trend |
| Labs | `dataforseo_labs/google/keyword_suggestions/live` | expand a seed into related terms |
| Labs | `dataforseo_labs/google/keyword_ideas/live` | ideas grouped by similarity |
| Labs | `dataforseo_labs/google/keyword_overview/live` | one keyword, full metrics |
| Labs | `dataforseo_labs/google/bulk_keyword_difficulty/live` | KD for up to 1000 keywords |
| Labs | `dataforseo_labs/google/search_intent/live` | intent labels for keywords |
| Labs | `dataforseo_labs/google/keywords_for_site/live` | keywords a site has data for |
| Labs | `dataforseo_labs/google/ranked_keywords/live` | what a domain/page ranks for |
| Labs | `dataforseo_labs/google/serp_competitors/live` | domains competing on a keyword set |
| Labs | `dataforseo_labs/google/competitors_domain/live` | competitors of a domain (organic) |
| Labs | `dataforseo_labs/google/domain_rank_overview/live` | domain footprint: traffic, keyword count |
| OnPage | `on_page/instant_pages` | live audit of up to 20 specific URLs |
| OnPage | `on_page/task_post` (+ `summary`, `pages`, `links`, `duplicate_tags`, `duplicate_content`, `non_indexable`, `redirect_chains`) | full site crawl then per-check queries |
| OnPage | `on_page/lighthouse/live/json` | Core Web Vitals for one URL |
| Backlinks | `backlinks/summary/live` | backlink + referring domain totals, anchors top |
| Backlinks | `backlinks/referring_domains/live` | who links to the target |
| Backlinks | `backlinks/backlinks/live` | individual links, filters, lost/broken |
| Backlinks | `backlinks/anchors/live` | anchor text distribution |
| Backlinks | `backlinks/competitors/live` | domains that share your link profile |
| Backlinks | `backlinks/domain_intersection/live` | link gap between 2-4 domains |
| Backlinks | `backlinks/history/live` | backlink growth over time |
| AI | `ai_optimization/llm_mentions/target_metrics/live` | mentions + AI search volume for a domain/keyword |
| AI | `ai_optimization/llm_mentions/top_mentioned_domains/live` (+ `_pages`, `_brands`) | who AI answers cite for a keyword |
| AI | `ai_optimization/llm_mentions/historical/live` | mention trend by month |
| AI | `ai_optimization/ai_keyword_data/keywords_search_volume/live` | search volume inside AI tools |

## Playbooks

Summaries; the worked recipes live in `references/playbooks.md`:

1. **Full SEO audit** - rank check + keyword footprint + backlink summary + on-page crawl; write one combined report.
2. **Keyword research** - seeds -> search_volume batch -> suggestions/ideas -> bulk KD + intent; scored shortlist.
3. **Rank check** - SERP live advanced per keyword; target's position, top-3, and SERP features; desktop vs mobile when asked.
4. **Backlink profile** - summary -> referring domains -> anchors -> competitors; flag spam and lost links.
5. **Competitor keyword gap** - serp_competitors or competitors_domain -> ranked_keywords per domain -> diff locally (there is no keyword-overlap endpoint) -> gap table.
6. **AI visibility** - llm_mentions for target domain vs competitors; which domains and pages get cited.

## How to read the numbers

- Google Ads volume is **bucketed, US-centric, and under-reports low-volume developer terms**. `volume: 10` or `null` means "below the ads threshold", not "no demand".
- `competition`/`competition_index` is **paid-search competition, not organic difficulty**. Use `keyword_difficulty` (Labs) for ranking difficulty.
- `cpc` is the **buyer-intent signal**: a high CPC on a modest-volume term flags a term worth owning.
- Weight **volume x CPC x momentum** together; treat all figures as directional, not exact.
- When one or two pages dominate impressions (legal pages, docs mirrors), report site metrics both raw and with those pages excluded, and name what you excluded.

## Reports

Default: write `<domain>-seo-audit-YYYY-MM-DD.md` in the working directory (or wherever the user directs). Always include:

- what was checked, with the market (location/language) used
- findings ranked by impact, each tied to evidence (URL, keyword, number)
- **total API cost spent and the remaining balance**
- recommended next actions, each tagged quick win vs structural

## Setup (once per machine)

Credentials resolve in order: environment (`DATAFORSEO_AUTH` base64, or `DATAFORSEO_LOGIN` + `DATAFORSEO_PASSWORD`) -> a `.env` in or above the working directory or `~/.env` -> `pass show seo/dataforseo` (lines `api-login:`, `pass:`, `base64:`). Override the pass entry with `DATAFORSEO_PASS_PATH`. The account must be email-verified with a positive balance.
