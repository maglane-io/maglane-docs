---
sidebar_label: Data storage
description: "Data storage reference for Maglane covering PostgreSQL authoritative records, Redis active proxy queues, result streams, and derived views."
---

# Data storage reference

Read [results, storage, and replay](../backend/results-and-storage.md) for a
step-by-step explanation. This reference describes the persisted models.

```mermaid
flowchart TD
    accTitle: Inventory and result storage
    accDescr: PostgreSQL reconstructs Redis active inventory. Workers read the queue and send results through a stream or memory buffer into a PostgreSQL transaction. Derived views refresh afterward.
    PG["PostgreSQL: authoritative resources and committed checks"] --> Queue["Reconstruct active inventory in Redis"]
    Queue --> Work["Checker workers"]
    Work --> Stream["Redis stream or memory result buffer"]
    Stream --> Commit["PostgreSQL statistics transaction"]
    Commit --> Views["Derived reputation, source counts, dashboards"]
```

Reconstructing Redis inventory does not recover results lost before the
statistics transaction. Back up PostgreSQL, Redis, backend data, and stable
secrets according to [backup and recovery](../operations/backup-and-recovery.md).

## PostgreSQL

Primary persistent store for:

- user accounts and global instance roles
- per-account notification read receipts
- workspaces, memberships, pending workspace invitations, workspace roles, and member preferences
- subscription entitlements and monthly usage periods
- proxy routes, workspace-managed proxies, and lifecycle state
- proxy statistics and reputation snapshots
- workspace-owned proxy tags and their managed-proxy assignments
- scrape sources, workspace source settings, automatic-tag rules, and relations
- SearXNG plugin state and discovered-source provenance (`searxng_states`, `searxng_discovered_sources`); `user_scrape_site.managed_by` marks plugin-managed subscriptions
- rotating proxies and the traffic counts of their last eight days

Default Docker setup persists Postgres data via named volume `postgres_data`.

Proxy routes can be shared across workspaces. The legacy `user_proxies` table
name remains for compatibility, but each row is a managed proxy keyed by
`workspace_id` and `proxy_id`. It stores that workspace's encrypted credential
copy, active/paused/archived state, pause reason, failure counter, and lifecycle
timestamps. A route is active in the checker queue while at least one workspace
actively manages it.

Tag catalogs and assignments are scoped to a workspace and managed proxy. Tags
are not copied into Redis queue payloads and do not add work to the steady-state
checker loop.

Workspace checker defaults and ordered tag rules are stored as JSON in
`workspaces.checker_config`. `proxy_checker_plans` contains only protocol keys
that differ from the workspace Default for a tagged managed proxy. Startup and
settings/tag mutations compile immutable runtime snapshots; workers resolve
checks from memory without loading credentials or tag assignments from the
database.

Workspace revision counters and `checker_proxy_changes` track which routes need
recompilation. The journal coalesces edits per workspace and route, letting
unchanged cached reconciliation skip assignment and projection reads. Removed
memberships retain temporary records so missed notifications cannot restore old
tag settings after a reimport. Retention maintenance expires committed removal
records after 24 hours and advances a full-refresh watermark before discarding
them. Workspace deletion removes its journal. The active recent-checks index
selects dashboard candidates before evidence aggregation.

Physical check history remains one row per event in `proxy_statistics`. Each
row records the verdict and configuration of every participating workspace,
together with transport and budget metadata. `checker_configs` gives each
workspace and configuration key an integer ID. History stores that ID instead
of the key: `evidence_id` for one workspace, `evidence_ids` for several. A
positive ID means the check succeeded and a negative ID means it failed.
`proxy_latest_statistics` is keyed by workspace, configuration, route, and
protocol. Current-health reads accept only
keys matching the current effective settings. Historical results retain their
original attribution, and retention removes obsolete latest pointers outside
checker workers. A pending projection suppresses current health until refresh
succeeds.

`proxy_response_bodies` stores each distinct judge response once, compressed
when that makes it smaller. Checks refer to it through
`proxy_statistics.response_body_id`. Reputation signals are stored in a compact
binary form. SQL tools therefore cannot read responses or signals directly; use
the [proxy API](../api/rest-proxies.md) instead.

Runtime maintenance precreates monthly partitions. `proxy_statistic_streams`
stores replay floors so retired event identities still reject historical replays;
restore PostgreSQL and Redis from coordinated backups.

`dashboard_snapshots` stores one dashboard snapshot per workspace and payload
version. Each row holds:

- a JSON inventory payload;
- the last health parts built on a clean workspace, with the checker
  generation and collection time they were built under;
- the lease that fences rebuilds, whose epochs come from
  `dashboard_lease_epoch_seq`.

The payload and the health parts together are at most 256 KiB. A rebuild that
cannot compute current health keeps the previous health parts, so the
dashboard can show them as previous results while checker settings apply. Rows cascade with their workspace; orphan
cleanup deletes rows nobody has touched for seven days. They are derived and can
be deleted at any time; the next dashboard request rebuilds them. Dashboard check
figures read `workspace_usage_periods`.

`proxy_daily_checks`, `proxy_check_totals` and `proxy_daily_check_proxy_backfills`
no longer exist. v2.1.0 stopped using them, and the v2.2.0 migration deletes
them. If you update from a version before v2.1.0, see
[dropping the daily check counter tables](../getting-started/updating.md#dropping-the-daily-check-counter-tables)
before updating several backends that share one database.

`scrape_source_tags` stores each workspace source subscription's automatic tag
selection. Its rules reference the existing workspace tag catalog. Source or tag
deletion removes the corresponding rule rows. Scraping adds ordinary managed
proxy tag assignments; changing or deleting a source rule does not remove those
assignments. Rules and assignments remain in PostgreSQL, outside queue payloads.

`workspace_subscriptions` is the entitlement snapshot and future billing seam.
It stores included, additional, and permitted-overage route capacity together
with plan constraints and private provider references. `workspace_usage_periods`
stores monthly active/peak routes, check attempts, and reserved managed-traffic
meters. Rotator request and payload-byte deltas are flushed to these rows in
batches. Membership rows never contain capacity.

`rotator_traffic` counts the requests of each rotating proxy by outcome, response
time range, and kind (HTTP request or tunnel). Listeners count in memory and
write every 15 seconds. Rows start as quarter hours; a background job merges
them into hours after about two hours and into six-hour spans after about a
day, and deletes them after eight days. The table therefore grows with the
number of rotating proxies in use and not with their requests: at most about
25 KB each, or 130 MB for 5,000 of them that are busy around the clock.

`workspace_invitations` contains only live, account-bound offers. Each row stores the workspace, recipient account, requested access, expiry, notification state, and an inviter email snapshot. The inviter foreign key is nullable so the workspace can continue to manage the invitation after the inviter leaves. Acceptance, decline, revoke, and expiry cleanup delete the row; Maglane does not retain invitation history.

The durable email outbox carries optional invitation notifications independently of invitation persistence. Outbox delivery state never controls whether an invitation can be accepted.

`notification_reads` stores the account ID, source-prefixed event ID, and first
read time. A unique account/event key makes repeated clicks idempotent. These
receipts survive browser changes and backend restarts and are deleted with the
account. They contain no invitation, incident, or release content. Their writes
come from notification clicks, outside checker and queue processing.

## Redis

Used for:

- queue/sync behavior across routines
- runtime distribution features
- leadership lock coordination

Runtime keys and channels use the `maglane:` prefix. Proxy queue keys use
`proxy:` and `proxy_queue*`. See [Upgrade to Maglane](../getting-started/upgrade-to-maglane.md)
for the migration order across backend instances.

Current queue payloads identify active workspace associations. Readers remain
compatible with legacy user-ID payloads during migration. Pausing or archiving
the final active association removes the route from checking and rotators.

Proxy queue credentials are plaintext by default to keep the checker hot path
fast. Treat Redis as trusted infrastructure and protect its network access,
storage, and backups. Optional application-level encryption is controlled by
`PROXY_QUEUE_ENCRYPT_CREDENTIALS`.

## File-based settings

Global settings are read/written at `data/settings.json` in local backend runs.

In containerized runs, persist this path with a volume if you require file-level durability beyond the container lifecycle.
