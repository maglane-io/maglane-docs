---
sidebar_label: Dashboard
description: "Read the Maglane dashboard: alive proxies and their history, problems that need attention, rotating proxy traffic, protocols, usage, reputation, and countries."
---

# Maglane dashboard and proxy metrics

Open `/dashboard` to see how many of the selected workspace's proxies work, what
needs your attention, and which proxies and sources are worth using. Confirm
the workspace in the top bar before comparing numbers with another member.
A workspace without proxies shows how to add the first ones.

## Read the measurements

| Card | What to use it for | What it does not prove |
| --- | --- | --- |
| Alive proxies | See how many active proxies passed their latest check, how that changed over the chosen range, and the history of the last 24 hours, 7 days, or 30 days. | An alive proxy is not automatically usable by every rotator. |
| Needs attention | Find open alert incidents, rotating proxies without alive proxies or with many failed requests, allowances that are used up or running out, and scrape sources that returned nothing. | An empty list covers these checks only. |
| Traffic | See how many requests went through your rotating proxies in the last 24 hours or 7 days, how many failed and why. | An answered request is not always a success: the target may have answered with an error. |
| Rotating proxies | Copy a listener address or open its connection details, and see its usable proxies and its requests of the last 24 hours. | The alive count is the eligible pool, not the traffic. |
| Scrape sources | Compare sources by their alive proxies, or show the ones whose last scrape had a problem. | A proxy found by several sources counts for each of them. |
| Usage | Follow the checks and scrapes of the monthly allowance, retries included, and this month's traffic through rotating proxies. | A check is not a request made by your application. |
| Protocols | See how many alive proxies support HTTP, HTTPS, SOCKS4, and SOCKS5. | The counts do not add up to the alive total: a proxy can support several protocols. |
| Reputation | See how recorded quality evidence is distributed over the active proxies. | A good label does not replace a successful current check. |
| Alive proxies by country | See where the alive proxies are, when enrichment is available. | Hostname routes do not acquire IP enrichment just because DNS resolves. |

Active, paused, and archived are lifecycle states. The card under the chart
splits the active proxies further: **Dead** proxies failed their latest check on
every protocol, and **Not checked yet** means there is no result under the
current checker settings. Most counts open the proxy list with the matching
filters. This replaces the filters you last applied there.

Use the workspace page for active capacity and a rotator's usable count for its
eligible pool. These numbers answer different questions. The results of each
judge are on the [judges page](checker-and-judges.md).

## Read the traffic of rotating proxies

Every request to a rotating proxy has one outcome:

| Outcome | Meaning |
| --- | --- |
| Answered or opened | Maglane received an answer through an upstream proxy, or opened a tunnel. |
| No eligible proxy | No proxy matched the rotating proxy's protocol and filters. |
| Connection failed | The upstream proxy could not be reached or refused the request. |
| Timed out | The upstream proxy did not answer in time. |
| Internal error | Maglane itself could not process the request. |
| Cancelled by the client | Your application left before the outcome. These are not failures and not part of the request count. |

The failed share is the part of the requests, without cancelled ones, for which
there was no answer and no tunnel. It appears from 20 requests up; below that
the card shows counts.

An HTTP status such as 403 or 502 counts as answered, because the target or the
upstream proxy sent it. The card lists answers with 4xx and 5xx separately. In
a tunnel, which clients use for HTTPS, Maglane cannot see the status, so a
tunnel counts as opened whatever the target answers inside it. **Details** shows
HTTP requests and tunnels apart.

Response times are recorded in ranges, so the card gives limits such as "at
least half took 250 ms or less". They run until the response headers or the
opened tunnel, not until the end of the transfer.

**Needs attention** lists a rotating proxy when more than 10% of its requests
failed since the start of the previous quarter hour, and marks it as a problem
above 50%. It needs at least 20 requests in that time.

The figures cover the current rotating proxies; the month's traffic under Usage
includes deleted ones. Requests rejected before a proxy is selected, such as
ones with wrong listener credentials, are not counted. Listeners write their
counts every 15 seconds. A backend that is killed loses the counts it has not
written, at most about 15 seconds.

## Investigate a change

If a healthy pool suddenly shrinks:

1. Check whether you switched workspaces or changed checker settings.
2. Open a few affected route details and compare current attributed results
   with their older history.
3. Inspect judges and shared request errors if many routes fail together.
4. Compare rotator filters and lifecycle state if routes look healthy but
   disappear from a pool.

History and latest evidence commit together. Dashboard snapshots, source
counts, and reputation refresh afterward, so brief differences are possible.
For a growing delay, use [observe and troubleshoot](../learn/observe-and-troubleshoot.md)
and [results and storage](../backend/results-and-storage.md).

## How current the dashboard is

The dashboard comes from a snapshot that the backend stores in PostgreSQL and
shares across backend instances. The header shows when the snapshot's data was
collected and, when it is not current, its state:

| State | Meaning |
| --- | --- |
| No label | The snapshot was published in the last 30 seconds, or during this page load. |
| Not current | The snapshot is up to ten minutes old, or the last rebuild failed while older data is still valid. A rebuild runs when one is allowed. |
| Updating | No valid snapshot yet or a rebuild is running. The page asks again every few seconds. Parts without data show a dash. |
| Previous results | Checker settings changed, and the health figures are still from the earlier settings. The header shows how old they are. |
| Update failed | The last rebuild failed and nothing valid is stored. The next rebuild is retried with a growing delay of up to ten minutes. |

A page load that finds an old snapshot starts one rebuild and waits up to two
seconds for it. Each workspace is rebuilt at most once every 30 seconds across
all instances, and a workspace nobody views is never rebuilt.

The health figures are alive, dead and unchecked proxies, protocols and
countries. After you change checker settings, the backend applies the
change and then builds the health figures again under the new settings. On a
large workspace this takes minutes. Meanwhile the dashboard keeps showing the
last results, labelled **Previous results** with their age. The header also
says what is still running: "Applying checker settings", then "Building
results for the new checker settings".

The previous figures stay visible while the page keeps checking for new
results for up to 30 minutes. It replaces them as soon as results for the new
settings are ready. Inventory figures stay visible throughout.

The month's checks are read live from the usage meter on every load. They use
the same count as the workspace allowance; the workspace page can run up to
about a minute ahead because it also counts usage not yet written.

Alive counts are recorded every ten minutes, except while changed checker
settings are applied. The chart shows a gap where nothing was recorded for
longer than usual. The counts are kept for
[`PROXY_SNAPSHOT_RETENTION_DAYS`](../reference/environment-variables.md#timeline-retention), 30
days by default. A shorter retention shortens the 30-day chart.

## Data sources

- GraphQL: [`viewer.dashboardView`](../api/graphql.md#dashboard-view),
  `viewer.aliveHistory`, `viewer.proxyHistory`
- REST: alerts, rotating proxies and [their traffic](../api/rest-rotating-proxies.md#get-apirotatingproxiestraffic),
  scrape sources, and workspace allowances

For a guided first result, follow [your first proxy workflow](../learn/first-proxy.md).
