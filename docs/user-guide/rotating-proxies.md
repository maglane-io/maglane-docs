---
sidebar_label: Rotating proxies
description: "Create and manage Maglane rotating proxy endpoints over TCP, QUIC, and HTTP/3 to serve healthy upstream proxies to your applications."
---

# Rotating proxy listeners

Rotating proxies let you expose stable listener endpoints while Maglane rotates upstream proxies from your healthy pool.

For a guided setup and curl request, follow
[your first proxy workflow](../learn/first-proxy.md#5-create-a-rotating-listener).
The [rotation internals chapter](../backend/rotation.md) explains current TCP
evidence, cursor selection, and tunnel behavior.

## Choose the upstream pool

Open **Upstream filters** in the creation form. Leave fields blank to keep
the full pool allowed by the selected protocol, reputation labels and uptime.
Each additional filter narrows that pool. The endpoint details show the saved
filters. The eligible count, manual rotation, live listener and usable-route
alerts all use the same rules.

- **Locations** match any selected area. For example, select Germany under
  **Whole countries**, then add Austria with Vienna as the city. That admits
  all of Germany and only Vienna in Austria. Selecting all of Austria as well
  would admit every Austrian city.
- **ISP contains** accepts comma-separated parts of names. Either `Telekom`
  or `Comcast` matches when you enter `Telekom, Comcast`.
- **Required tags** must all be assigned in this workspace. Removing a tag
  assignment immediately excludes that route from new selections. Deleting a
  required tag leaves the pool empty, even if a new tag has the same name.
- **Proxy type**, **anonymity** and **upstream ports** each accept any of
  their selected values. **Upstream credentials** refers to the upstream
  proxy's username and password. Listener access is configured separately.
- **Max response time** and **max check age** use the latest qualifying
  check for the upstream protocol. **Min reputation score** uses the overall
  score from 0 to 100. All limits include their endpoints.

A route without the requested location or ISP data cannot match that filter.
[IPGeolocation.io](ipgeolocation.md) or an optional [GeoLite City database](geolite.md)
can supply city and region names. ISP matching uses the stored company or ASN
organization and any ISP reported by AbuseIPDB. Allow enrichment to refresh
after an upgrade. If the count is zero, check the selected protocol and tags
first, then try fewer filters.

To change an existing pool, open the endpoint details and select **Edit
upstream filters**. Save to apply the policy to new selections. The listener
keeps its address, credentials and rotation cursor. Existing connections
continue using their selected upstream. **Clear filters** removes the
additional conditions while keeping the original uptime and reputation labels.

## Follow the traffic

The dashboard shows how many requests each rotating proxy received in the last
24 hours and how many failed, with the reasons. See
[the traffic of rotating proxies](dashboard.md#read-the-traffic-of-rotating-proxies)
for what the figures mean.

## Endpoints

- `GET /api/rotatingProxies`
- `GET /api/rotatingProxies/traffic`
- `POST /api/rotatingProxies`
- `PUT /api/rotatingProxies/{id}/filters`
- `DELETE /api/rotatingProxies/{id}`
- `POST /api/rotatingProxies/{id}/next`

## Create payload

```json
{
  "name": "residential-good",
  "instance_id": "your-backend-instance-id",
  "protocol": "http",
  "listen_protocol": "http",
  "transport_protocol": "tcp",
  "listen_transport_protocol": "tcp",
  "auth_required": false,
  "reputation_labels": ["good", "neutral"]
}
```

Use an actual instance ID returned by `GET /api/rotatingProxies/instances`.
The UI's instance selector uses this list. It includes instances with free
listener ports; the example string above is a placeholder.

The rotating proxy belongs to this instance ID, and only the backend with that
ID opens its listener. If the ID changes, for example after a manual update, the
listener stays closed. See
[Instance ID and rotating proxies](../getting-started/updating.md#instance-id-and-rotating-proxies).

## Validation behavior

- `name` is required and max length is 120
- `instance_id` must select an available backend instance with free listener ports
- `protocol` must be one of `http`, `https`, `socks4`, or `socks5`, independently of the workspace's Default checker settings
- `auth_required=true` requires both username and password
- listener ports are allocated from configured rotating port range

You can create a rotator before enabling checks or building a healthy proxy pool.
If Default checker settings have no enabled protocols, the UI shows a warning
and still allows creation. The rotator can serve traffic once healthy upstream
proxies are available for its selected protocol. Enable checks in Default
settings or a matching tag rule.

## Protocol and transport notes

- Upstream proxy protocol can be `http|https|socks4|socks5`
- Listener protocol defaults to upstream protocol
- Transport supports `tcp`, `quic`, and `http3`
- SOCKS listeners require TCP transport
- Upstream proxies can use provider hostnames, IPv4, or IPv6. IPv6 listener and upstream endpoints use bracketed `host:port` notation. Provider hostnames use normal `host:port` notation and resolve when the rotator connects.
- Only active managed proxies in the rotator's workspace are eligible upstreams.

Upstream connections currently use TCP, including when the incoming listener
uses QUIC or HTTP/3. A candidate needs a successful TCP check for the rotator's
workspace and current effective checker settings. A tag rule can remove that
check or change it to QUIC, which makes that route ineligible for TCP rotation.
Results from another workspace or an older configuration do not qualify it.
Uptime filters also use that workspace's matching TCP evidence. After an
upgrade or a settings change, rotation waits for applicable checks to complete.
