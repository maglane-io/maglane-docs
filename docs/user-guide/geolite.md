---
sidebar_label: GeoLite
description: Configure MaxMind GeoLite2 country and ASN database downloads and local proxy IP enrichment.
---

# GeoLite plugin: MaxMind country and ASN data

The optional GeoLite plugin downloads MaxMind's `GeoLite2-Country` and
`GeoLite2-ASN` databases and enriches literal-IP proxies locally with country,
ASN/organization, and estimated network type. Because lookups run against local
`.mmdb` files, GeoLite does not send proxy IPs to an external API on every
check. It does not discover proxy routes or replace Maglane's protocol and
health checks.

## Configure the plugin

1. Create a free [MaxMind GeoLite2](https://www.maxmind.com/en/geolite2/signup)
   account and generate a license key.
2. As an instance administrator, open **Plugins → GeoLite** (`/plugins/geolite`).
3. Enter your **MaxMind license key**. Maglane sends it only to MaxMind when
   downloading `.mmdb` archives and stores it in `data/settings.json`.
4. Optionally enable **Automatic updates** and set the **Update every**
   interval (default: **1 day**; maximum: 30 days, 23 hours, 59 minutes, and 59
   seconds). MaxMind publishes updated databases at most once per day.
5. Toggle **Enabled** on and click **Save GeoLite settings**.

The settings page shows **Last update**, **Next update**, and the configured
**Interval**, and alerts you if the local database becomes stale. Disabling the
plugin stops further downloads while keeping each proxy's last known location
and network type.

## What GeoLite enriches

GeoLite inspects literal IPv4 and IPv6 addresses. Hostname proxy routes keep
their DNS name as identity and are not resolved into stored IP identities for
GeoLite lookups.

Using `GeoLite2-Country.mmdb`, `GeoLite2-ASN.mmdb`, and local reverse-DNS
heuristics, Maglane derives:

- **Country** from `GeoLite2-Country`
- **ASN and organization** from `GeoLite2-ASN`
- **Estimated network type** (`Datacenter`, `ISP`, or `Residential`): known
  hosting ASNs and cloud/hosting organization names map to **Datacenter**,
  broadband/telecom organization names map to **ISP**, and `ISP` or unknown
  estimates can be refined to **Residential** when reverse-DNS host labels show
  residential access markers (without conflicting server or mobile markers).

Reverse-DNS lookups use a **2-second** timeout and an in-memory cache of up to
20,000 entries for **12 hours**.

If [IPGeolocation.io](ipgeolocation.md) is also enabled and holds a fresh cached
classification for an IP, GeoLite refreshes do not overwrite that provider
label.

## City and region filters

For local city and region data, place a current `GeoLite2-City.mmdb` in
`data/geolite/` alongside the ASN database on **each backend replica**.
Restart the backend to load it and allow the geo refresh to run. Maglane
prefers this file for country, region and city names. The automatic updater
and Redis distribution still manage only Country and ASN, so keep the optional
City file up to date yourself. Alternatively, use [IPGeolocation.io](ipgeolocation.md).

## Updates and multi-instance replicas

Databases are written atomically to `data/geolite/GeoLite2-Country.mmdb` and
`data/geolite/GeoLite2-ASN.mmdb` (keep the `backend_data` volume across
container updates) and reloaded in memory without restarting the backend.

- **Single updater:** A leader-elected routine (`maglane:leader:geolite_update`)
  downloads archives from MaxMind (2-minute HTTP timeout) and publishes updated
  databases via Redis so other backend replicas stay in sync.
- **Automatic geo refresh:** Whenever a fresh database is downloaded—and on the
  scheduled proxy geo-refresh timer (default: **1 day**, leader-elected via
  `maglane:leader:proxy_geo_refresh`)—Maglane refreshes stored proxy metadata in
  batches of 512 routes.

GeoLite updates and geo-refresh passes run out-of-band and add no work to the
proxy checker hot loop.
