# DataForSEO endpoint reference

Prices are not inlined in the docs. Observed on this account 2026-10-30 (US/en), re-probe if stale; unmarked entries: probe with the smallest payload and read the `cost` line before batching.

All paths are POST bodies `[payload]`. Shared request fields: `location_code` (default `2840` US) and `language_code` (default `"en"`); either can be replaced by `location_name`/`language_name`. Doc for any path: `https://docs.dataforseo.com/v3/<path>.md`.

## Appendix

### `appendix/user_data`
Balance, limits, rates. Free. **GET** (wrapper auto-selects). Response: `tasks[0].result[0].money.balance`, `.rates`, `.limits`.
Used by `dfs.mjs balance`.

## SERP API

### `serp/google/organic/live/advanced`
Full parsed SERP for one keyword: organic items, paid, featured snippet, AI Overview, local pack, related questions.
**Observed $0.002 per keyword at depth 10.**
Request: `keyword` (required), `location_code`, `language_code`, `device` (`desktop`|`mobile`), `depth` (default 10, max 200; billed per each 10 results), `search_param`... keep defaults otherwise.
Response: `tasks[0].result[0].items[]` with `rank_group`, `rank_absolute`, `type` (`organic`, `paid`, `featured_snippet`, `ai_overview`, `local_pack`, ...), `domain`, `url`, `title`. Find a target domain by matching `domain` (include subdomains).
Gotchas: `load_async_ai_overview: true` costs extra $0.002; use only when the user asks about AI Overviews. Cost grows with `depth`.

### `serp/google/organic/live/regular`
Same request shape, organic results only, cheaper. Use for plain rank checks.

### `serp/google/organic/task_post` (+ `serp/tasks_ready` + `serp/google/organic/task_get/advanced/{id}`)
Queue up to 100 SERP tasks in one call, collect later. Cheaper per task than live, use for batches > 10 keywords. Collection is **GET** `serp/google/organic/task_get/advanced/{id}` (or `.../regular/{id}` to match what you posted): `dfs.mjs run /v3/serp/google/organic/task_post @tasks.json --get "/v3/serp/google/organic/task_get/advanced/{id}"`.

## Keywords Data API

### `keywords_data/google_ads/search_volume/live`
Volume, CPC, competition, 12-month trend for up to **1000 keywords per request**. **Observed $0.09 per request** (1 keyword or 1000, same price).
Request: `keywords` (required, max 1000, each max 80 chars), `location_code`, `language_code`.
Response: `tasks[0].result[]` rows with `keyword`, `search_volume`, `cpc`, `competition`, `monthly_searches[]`, `low_top_of_page_bid`, `high_top_of_page_bid`.
Gotchas: **billed per request, not per keyword** (1 keyword costs the same as 1000). Max 12 requests/minute. Google Ads groups similar keywords: split close variants you care about into separate calls. `search_volume: null` = below threshold, not zero.

## DataForSEO Labs API

Keyword database (clickstream-enriched). All live, all take `location_code` + `language_code`.

### `dataforseo_labs/google/keyword_suggestions/live`
Expand a seed: full-text match with extra words added. Request: `keyword`, `location_code`, `language_code`, `limit` (default 700, max 1000... probe), `include_serp_info`, `include_keyword_difficulty`... Response rows: `keyword`, `keyword_info.search_volume`, `keyword_info.cpc`, `keyword_properties.keyword_difficulty`, `intent_info`.
Use for: breadth around a seed.

### `dataforseo_labs/google/keyword_ideas/live`
Like suggestions but groups related terms. Use for: clusters/topics.

### `dataforseo_labs/google/keyword_overview/live`
Full metrics for up to 10 keywords... probe. Volume, KD, CPC, intent, SERP features in one row.

### `dataforseo_labs/google/bulk_keyword_difficulty/live`
KD (0-100) for up to 1000 keywords. Request: `keywords`, `location_code`, `language_code`. Response rows: `keyword`, `keyword_difficulty`.

### `dataforseo_labs/google/search_intent/live`
Intent labels for up to 1000 keywords: `informational`, `navigational`, `commercial`, `transactional`.

### `dataforseo_labs/google/keywords_for_site/live`
Keywords the database has for a domain. Request: `target` (domain), filters/sort/limit.

### `dataforseo_labs/google/ranked_keywords/live`
Keywords a domain or exact URL ranks for, with position, volume, CPC, KD, traffic estimate. Request: `target`, `location_code`, `language_code`, `limit` (page through with `offset`), filters (e.g. `position` <= 20).
The core endpoint for gap analysis and footprint.

### `dataforseo_labs/google/serp_competitors/live`
Domains competing in the SERPs of a keyword set, with visibility/etv scores. Request: `keywords` (array), `limit`.

### `dataforseo_labs/google/competitors_domain/live`
Competitors of a domain based on common keywords. Request: `target`, `limit`, `item_types` (e.g. `["organic"]`).

### `dataforseo_labs/google/domain_rank_overview/live`
Domain footprint: organic keywords count, cost estimate, traffic estimate, backlink totals.

## OnPage API

### `on_page/instant_pages`
Live audit of specific URLs (no site crawl). **Observed $0.0015 per URL** (JavaScript enabled). **Up to 20 tasks (1 URL each) per request, max 5 URLs per domain, 30 concurrent.**
Request: array of up to 20 task objects: `{"url": "https://...", "enable_javascript": true, "enable_browser_rendering": true}` (rendering costs extra; skip unless Core Web Vitals matter).
Response: per-URL `checks` dict (h1 lengths, canonical, noindex, broken, title/description length/duplicates...), `meta`, `content`, `onpage_score`.
Gotchas: `40501` = a crawl of that host is already queued; wait or skip.

### `on_page/task_post`
Full site crawl. **Observed under $0.001 per page** (5-page crawl ≈ $0.0008); rendering/JS parameters cost extra. Request: `target` (domain), `max_crawl_pages` (start with 100), `crawl_depth`, `enable_content_parsing`, `enable_browser_rendering` (extra cost), `allow_subdomains`.
Then: `dfs.mjs run /v3/on_page/task_post @crawl.json --timeout 900` (posts, polls `tasks_ready`, collects `GET /v3/on_page/summary/{id}`).
There is no plain `on_page/task_get`; results come from the per-check endpoints below using the task `id`.

### OnPage post-crawl queries (free; `GET on_page/<check>/{id}` or POST `{"id": "<task-id>", ...filters/limits}`)
- `on_page/summary` - counts per check across the crawl (the report skeleton)
- `on_page/pages` - per-page rows with all checks; filter with `filters`, sort with `order_by`
- `on_page/duplicate_tags` / `on_page/duplicate_content` - duplication clusters
- `on_page/non_indexable` - pages blocked by robots/noindex/canonical-away
- `on_page/redirect_chains` - redirect problems
- `on_page/links` - internal/external link graph
- `on_page/keyword_density` - over-optimized terms
- `on_page/lighthouse/audits` - Lighthouse results when the crawl ran `audit` parameters

### `on_page/lighthouse/live/json`
Core Web Vitals + Lighthouse categories for one URL, no crawl. Request: `url`, `lighthouse_version`... probe defaults.

## Backlinks API

All live; `target` is a domain or URL. Scope it with `mode`... probe per endpoint.

### `backlinks/summary/live`
Totals: backlinks, referring domains/networks, dofollow share, top anchors, backlink + referring domain rank, spam score summary. The first call of any link audit.

### `backlinks/referring_domains/live`
Referring domains sorted by rank; rows include `domain`, `rank`, `backlinks`, `first_seen`, `last_seen`, `spam_score`. Filter/sort supported.

### `backlinks/backlinks/live`
Individual links: `url_from`, `anchor`, `dofollow`, `rank`, `first_seen`, `last_seen`, `is_lost`, `is_broken`. `mode: "as_is"` for raw rows, `one_per_domain` for a deduped sample.

### `backlinks/anchors/live`
Anchor text distribution with counts and ranks.

### `backlinks/competitors/live`
Domains with a similar link profile. The link-based competitor list.

### `backlinks/domain_intersection/live`
Common/unique referring domains for 2-4 domains: the link-gap view (who links to competitors but not to us).

### `backlinks/history/live`
Backlink + referring domain counts over time; growth or decline story.

## AI Optimization API

### `ai_optimization/llm_mentions/target_metrics/live`
Mentions + `ai_search_volume` for one target (domain or keyword). Request: `target`, `platform`... probe (`google` = AI Overviews, `chat_gpt`, others per docs), `location_code`, `language_code`, `date_range`.
Response: mention counts, cited pages count, `ai_search_volume`.

### `ai_optimization/llm_mentions/top_mentioned_domains/live` (+ `top_mentioned_pages`, `top_mentioned_brands`)
Who gets cited for a keyword set: rows with domain, mentions, rank. Use for: "which sites do AI answers cite for X". `_lite` variants are cheaper with fewer fields.

### `ai_optimization/llm_mentions/historical/live`
Month-by-month mentions + AI search volume for a target; trend story.

### `ai_optimization/ai_keyword_data/keywords_search_volume/live`
Search volume **inside AI tools** for a keyword set. Pairs with Google Ads volume to compare classic vs AI demand.

Also available (task-based, pricier): per-LLM `llm_responses` endpoints (chat_gpt, claude, gemini, perplexity) that fetch actual model answers; see `ai_optimization/<provider>/llm_responses/*.md` docs. Quote cost to the user before use.


## Sample prices

Observed on this account on 2026-10-30 (US/en). Prices can change, so probe again before a large run.

- Keyword search volume: $0.09 per request (up to 1000 keywords included)
- SERP advanced: $0.002 per keyword (depth 10)
- OnPage instant_pages: $0.0015 per URL
- OnPage crawl: under $0.001 per page (post-crawl queries free)
- user_data, tasks_ready, task_get: free
