# DataForSEO playbooks

Worked recipes. `DFS` is `node ~/.claude/skills/dataforseo/scripts/dfs.mjs`. Every playbook starts with `$DFS balance` and ends by reporting total cost spent and remaining balance. Cost tiers are rough; probe-calibrate before big batches.

## 1. Full SEO audit of a domain

When the user says "audit site X" without a narrower ask. Combines playbooks 2-4 in a light pass plus an on-page check. If the user owns the site, use the `search-console` skill for current queries, pages, and index status.

1. `balance` -> agree market (default US/en) -> probe-calibrate SERP cost.
2. Footprint: `dataforseo_labs/google/domain_rank_overview/live` with `{"target":"example.com"}`.
3. Top keywords: `dataforseo_labs/google/ranked_keywords/live` `{"target":"example.com","limit":50,"order_by":"keyword_info.search_volume,desc"}`.
4. Backlink summary: `backlinks/summary/live` `{"target":"example.com"}`.
5. Key pages: `on_page/instant_pages` with up to 5 URLs (home + 4 top pages from `onpage_score` or traffic).
6. Report: `<domain>-seo-audit-YYYY-MM-DD.md` per SKILL.md conventions.

Tier: ~$0.15-0.40 observed (dominated by the $0.09 search_volume request and any SERP keywords). Ask before exceeding $0.50.

## 2. Keyword research

1. Collect seeds from the user (or the site's pages). For a site that the user owns, also take queries from the `search-console` skill.
2. Volumes: `keywords_data/google_ads/search_volume/live` with all seeds in one call (up to 1000; per-request billing). Note `null` = below threshold, not zero.
3. Expand: `dataforseo_labs/google/keyword_suggestions/live` per seed (`{"keyword":"seed","limit":100}`), dedupe across seeds.
4. Score: `dataforseo_labs/google/bulk_keyword_difficulty/live` + `search_intent/live` for the merged list (batch them).
5. Shortlist by volume x CPC x intent, note rising terms from `monthly_searches` trends.
6. Output: table (keyword, volume, CPC, KD, intent, note) + top 10 recommendations.

Tier: ~$0.10-0.30 observed (search_volume $0.09/request + Labs suggestions calls; probe Labs before large limits).

## 3. Rank check

1. Terms: from the user, or `ranked_keywords` for their domain.
2. Per keyword: `serp/google/organic/live/advanced` `{"keyword":"...","location_code":2840,"language_code":"en","depth":20}` (depth 10 is enough for top-10 checks).
3. Find the target domain in `items[]` (match `domain` including subdomains); record `rank_group`, `rank_absolute`, `url`, `title`.
4. Always record top-3 + notable SERP features (featured snippet, AI Overview, local pack) since they change CTR.
5. Mobile comparison when asked: same call with `"device":"mobile"`.
6. Output: position table with change arrows if a prior report exists, plus SERP-feature notes.

Tier: $0.002 per keyword at depth 10 observed (advanced); depth and mobile double the per-keyword set. 20 keywords ≈ $0.04-0.08.

## 4. Backlink profile

1. `backlinks/summary/live` `{"target":"example.com"}` - totals, ranks, spam share, top anchors.
2. `backlinks/referring_domains/live` `{"target":"example.com","limit":50,"order_by":"rank,desc"}` - quality view.
3. `backlinks/backlinks/live` `{"target":"example.com","mode":"as_is","limit":100,"filters":{"is_lost":["=",true]}}` - recently lost links (or `is_broken`).
4. `backlinks/anchors/live` - over-optimized/branded anchor mix.
5. `backlinks/competitors/live` - link-profile neighbors.
6. Report: totals, top domains table, spam flags, lost-link watchlist, 3 actions.

Tier: unprobed; start with `backlinks/summary` (single request) and probe each detail endpoint before large pulls.

## 5. Competitor keyword gap

There is no keyword-overlap endpoint in Labs. Diff locally:

1. Competitor set: `dataforseo_labs/google/serp_competitors/live` `{"keywords":["..."],"item_types":["organic"],"limit":10}` (or `competitors_domain/live` from the target domain).
2. `ranked_keywords/live` for the target and each of 2-3 competitors (`limit` 200-500, filter to positions 1-20).
3. Diff in memory: keywords where a competitor ranks top-10 and the target ranks > 20 or absent.
4. Score gap rows by volume x CPC x KD; tag intent if useful.
5. Output: gap table per competitor + shared "everyone ranks but us" list.

Tier: `ranked_keywords` is the cost driver; unprobed, probe one call and price by `limit` before scaling to 3 domains.

## 6. AI visibility

These endpoints show mentions and citations. For a site that the user owns, the `search-console` skill gives clicks and impressions from Google's AI features.

1. Baseline: `ai_optimization/llm_mentions/target_metrics/live` for the target domain and 2-3 competitors (separate calls, same market).
2. Landscape: `ai_optimization/llm_mentions/top_mentioned_domains/live` for the head keyword (who gets cited).
3. Trend: `historical/live` for the target when the user asks whether visibility is growing.
4. Report: mention counts + ai_search_volume vs competitors, top-cited domains, and which of the target's pages get cited (from `top_mentioned_pages` for the keyword set).
5. Cross-check classic vs AI demand with `ai_optimization/ai_keyword_data/keywords_search_volume/live`.

Tier: probe each llm_mentions endpoint once before batching; prices are new and unverified here.
