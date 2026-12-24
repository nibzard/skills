---
name: search-console
description: Read Google Search Console data for sites that the user owns, through scripts/gsc.mjs. Use for real clicks, impressions, CTR, and average position, traffic drops, performance in Google's AI features, URL index status, and sitemap errors. For other sites, search volume, or backlinks, use dataforseo.
---

# Search Console

First-party Google Search data for verified properties. The API is free, and the script only reads. It needs Node.js 20 or later.

## Commands

```bash
GSC="node ~/.claude/skills/search-console/scripts/gsc.mjs"

$GSC sites                                   # properties that the account can read
$GSC query sc-domain:example.com '{"dimensions":["query"]}' --days 28
$GSC query <site> @query.json --all          # every page of rows
$GSC inspect <site> <url> [<url>...]         # index status, one JSON line for each URL
$GSC sitemaps <site>                         # errors, warnings, last download
```

Run `sites` first and copy the property exactly. `sc-domain:example.com` and `https://www.example.com/` are different properties.

JSON goes to stdout. The date range and row count go to stderr. Without dates in the payload, the range ends three days ago, because final data arrives late.

Exit codes: `0` ok, `2` usage, `3` authentication or permission, `4` quota, `5` API or network error.

## Query payload

The payload is the body of [`searchanalytics.query`](https://developers.google.com/webmaster-tools/v1/searchanalytics/query).

- `dimensions`: `date`, `query`, `page`, `country`, `device`, `searchAppearance`, `hour`, `brandedClassification`.
- `type`: `web` (default), `image`, `video`, `news`, `discover`, `googleNews`, `webMultimodal`.
- `scope`: `overall` (default) or `generativeAi`.
- `dataState`: `final` (default), `all` for fresh partial data, `hourly_all` with the `hour` dimension.
- `rowLimit`: 1000 by default, 25,000 at most.

```json
{
  "startDate": "2026-11-01",
  "endDate": "2026-11-30",
  "dimensions": ["query", "page"],
  "dimensionFilterGroups": [
    {"filters": [{"dimension": "page", "operator": "contains", "expression": "/blog/"}]}
  ]
}
```

## Playbooks

- **Pages with low CTR**: query by `query` and `page`. Find rows with high impressions, a position from 1 to 10, and a CTR below other rows at a similar position on the same site. Suggest title and snippet changes. Rows at positions 8 to 20 need better content or links instead.
- **Traffic drop**: compare two ranges of equal length that start on the same weekday. Get totals by `date` first, then find the loss by `page`, `query`, `device`, and `country`. Fewer impressions suggest a ranking, index, or demand change. Stable impressions with fewer clicks suggest a CTR change. Run `inspect` on the pages that lost most.
- **AI features**: set `"scope": "generativeAi"` and group by `page` or `date`. Compare with `overall` for the same range.
- **Index check**: run `sitemaps`, then `inspect` on the important URLs. Report `verdict`, `coverageState`, `lastCrawlTime`, and any difference between `googleCanonical` and `userCanonical`.

## Read the numbers

- Google omits rare queries for privacy, and returns only top rows. The sum of rows by `query` is less than the site total. Get totals from a request without `query` or `page`.
- `--all` cannot pass Google's limit of 50,000 rows per day for each search type.
- `generativeAi` data starts on 2026-05-18. It has no average position, and does not separate AI Overviews from AI Mode. It is part of `overall`, so do not add the two.
- `ctr` is a fraction from 0 to 1. Dates are in Pacific time.
- `inspect` reports the indexed version, not a live test. The quota is 2,000 URLs per day for each property.

In a report, state the property, date range, search type, and any excluded rows.

## Setup

The user signs in once with OAuth. One sign-in covers every property that the Google account can read.

1. In Google Cloud, create a project and enable the Google Search Console API.
2. Configure the OAuth consent screen. Choose **Internal** if the account is in a Google Workspace organization. Otherwise choose **External** and publish the app, because Google expires the sign-in after 7 days while the status is **Testing**.
3. Create an OAuth client of type **Desktop app** and download its JSON.
4. Run `$GSC login client.json` and open the link. After approval, the browser fails to load a `127.0.0.1` page. This is expected.
5. Copy the full address of that page and run `$GSC login client.json '<address>'`. The code in it works once and expires soon.
6. Run `$GSC sites`. Then delete `client.json`.

The sign-in is saved in the `pass` entry `seo/search-console`, and replaces what is there. `GSC_PASS_PATH` changes the entry. `GSC_KEY_FILE` uses a file instead. Do not print the credentials.

A service account key in the same place also works, if Search Console accepts its email as a user. Since April 2026, it rejects many service accounts with "email not found".
