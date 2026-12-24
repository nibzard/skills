# Search Console access

Research date: 2026-12-23

## Decision

Use the official Search Console API in a separate `search-console` skill. `dataforseo` links to it. The two differ in cost, credentials, and the sites that they cover.

## Verified findings

- The [API discovery document](https://searchconsole.googleapis.com/$discovery/rest?version=v1), revision 20261216, has methods for sites, search analytics, URL inspection, and sitemaps. The read-only scope covers every method that the skill uses.
- The [query reference](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) documents `scope: generativeAi`. Data starts on 2026-05-18 and has no average position.
- The [usage limits](https://developers.google.com/webmaster-tools/limits) allow 2,000 URL inspections per day for each site.
- The [paging guide](https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data) says to read until an empty page. The limit is 50,000 rows per day for each search type.
- `https://searchconsole.googleapis.com/mcp` answers `tools/list` without credentials and has a tool that queries performance data.

## Reported by secondary sources

- AI data has no queries, and does not separate AI Overviews from AI Mode: [Mojo Dojo](https://mojodojo.io/blog/search-console-api-ai-overviews-ai-mode-data).
- The MCP endpoint is undocumented and has no URL inspection or sitemap tools: [Search Engine Journal](https://www.searchenginejournal.com/google-server-lets-ai-assistants-query-search-console-data/602670/).

- Since April 2026, Search Console rejects new service accounts with "email not found": [community thread](https://support.google.com/webmasters/thread/429020059), [PiunikaWeb](https://piunikaweb.com/2026/05/01/google-service-account-email-not-found-bug/). We saw the same error on 2026-12-23.

## Authentication

- OAuth is the default. It stays read-only, and one sign-in covers all properties.
- A service account can also verify a site itself through the Site Verification API. We rejected this: it gives the account owner rights and needs a DNS record for each domain.
- Google expires refresh tokens after 7 days when an external app has the status "Testing": [OAuth documentation](https://developers.google.com/identity/protocols/oauth2).

## Open questions

- The skill has not read a real property. A service account token worked, but its property list was empty.
- We found no confirmed fix for the service account fault.
