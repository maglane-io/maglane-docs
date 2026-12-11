---
sidebar_label: AbuseIPDB
title: "AbuseIPDB plugin: proxy IP reputation"
description: Configure AbuseIPDB IP reputation checks, automatic quota pacing, and proxy reputation scoring.
---

# AbuseIPDB

The optional AbuseIPDB plugin enriches managed, literal-IP proxies with abuse
report data from the [AbuseIPDB v2 API](https://docs.abuseipdb.com/#check-endpoint).
It feeds abuse confidence scores into each proxy's overall reputation so you can
spot noisy or flagged IPs and keep them out of rotating proxy pools. It does not
discover proxy routes or replace Maglane's protocol and health checks.

## Configure the plugin

1. Create an API key in your [AbuseIPDB account](https://www.abuseipdb.com/account/api).
2. As an instance administrator, open **Plugins → AbuseIPDB** (`/plugins/abuseipdb`).
3. Enter your **API key**. Maglane uses it only for `GET /api/v2/check` requests
   and stores it in the backend's `data/settings.json`.
4. Set **Report max age** (`1`–`365` days; default `30`). AbuseIPDB ignores
   reports older than this window when calculating confidence scores and report
   counts.
5. Toggle **Enabled** on and click **Save AbuseIPDB settings**. The background
   worker detects configuration changes within a minute.

The settings page displays **Requests left today**, **Quota resets**, **Last API
check**, and the latest error message if a lookup fails. Daily quota totals
populate automatically from AbuseIPDB's `X-RateLimit-Limit`,
`X-RateLimit-Remaining`, and `X-RateLimit-Reset` response headers after the
first check completes.

## Scope and stored data

Lookups run only for proxies that belong to at least one workspace and store a
literal IPv4 or IPv6 address. Hostname proxy routes keep their DNS name as
identity and are not resolved into stored IP identities for AbuseIPDB checks.

Each successful check stores one record per proxy in `abuseipdb_checks` with:

- `abuse_confidence_score` (`0`–`100`)
- `total_reports` and `num_distinct_users`
- `usage_type`, `isp`, `domain`, and `country_code`
- `is_whitelisted`, `is_tor`, and `last_reported_at`
- `checked_at`

Proxy details also include a direct link to inspect the IP on
`abuseipdb.com/check/<ip>`.

## Reputation scoring

After storing a check, Maglane immediately recalculates that proxy's reputation:

- Maglane converts AbuseIPDB's confidence score to a `0`–`100` reputation signal:
  `100 - abuse_confidence_score`.
- For the proxy's **overall** reputation, Maglane blends **80% AbuseIPDB score**
  and **20% checker score** when checker samples exist (or uses the AbuseIPDB
  score directly when no checker samples exist yet).
- Per-protocol reputation scores remain based on checker metrics only.
- Overall reputation labels follow the standard thresholds: `good` (`>= 80`),
  `neutral` (`>= 40`), and `poor` (`< 40`).

Rotating proxy listeners that filter upstreams by reputation label
(`good`, `neutral`, `poor`) use these updated overall labels automatically. The
stored AbuseIPDB fields are also included under `signals.abuseipdb` in the
overall reputation payload returned by the API.

Disabling the plugin stops new AbuseIPDB API requests; previously recorded
checks remain in `abuseipdb_checks`.

## Quota pacing and background load

A single elected leader worker (`maglane:leader:abuseipdb`) runs across backend
replicas so multi-instance deployments do not send duplicate checks.

- **Selection order:** Unchecked proxies run first, followed by proxies whose
  last check is older than **24 hours**, ordered oldest first.
- **Automatic pacing:** After each check, Maglane spreads remaining requests
  evenly until `X-RateLimit-Reset` (`time_until_reset / daily_remaining`),
  clamped between **1 second** and **1 hour**.
- **Quota and error backoff:** When `daily_remaining` reaches `0` before the
  reset time, the worker pauses until reset. Failed checks respect AbuseIPDB's
  `Retry-After` header (up to 1 hour) or back off for **15 minutes** (the same
  idle interval used when no unchecked or stale proxies remain). Each HTTP
  request uses a **20-second** timeout.

AbuseIPDB lookups run entirely out-of-band and add no work to the proxy checker
loop, dashboard queries, or proxy list queries.
