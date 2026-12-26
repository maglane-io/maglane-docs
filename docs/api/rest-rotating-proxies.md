---
description: "Create and inspect rotating listeners, choose an instance, and test upstream selection with the REST API."
---

# REST: rotating proxies

Rotating proxies expose stable listener ports and rotate through alive upstream proxies.

The API configures listeners. Your application sends proxy traffic to the
allocated listener host/port, using its listener protocol and credentials.
The API bearer token is not a listener password.

## Create and verify a listener

1. Read `GET /api/rotatingProxies/instances` and select an available ID.
2. Choose a supported upstream protocol. To serve traffic, active routes need
   current successful TCP evidence for it, with checks enabled through Default
   settings or matching tag rules. You can create the listener before that pool
   is ready.
3. Create the rotator with that instance ID. For access by other clients, supply
   listener authentication with dedicated username/password values.
4. Read the created/listed rotator's `listen_address` and allocated port.
5. Send a real proxy request through that listener. The
   [first curl workflow](../learn/first-proxy.md#5-create-a-rotating-listener)
   shows an HTTP listener example.

Start with broad pool filters while diagnosing eligibility, then narrow them.
The creation example below includes uptime and reputation filters to illustrate
their fields; those filters can legitimately leave an empty pool.

## Selection behavior

Only active management in the selected workspace qualifies. A route needs
successful current TCP evidence for the upstream protocol, plus the configured
[upstream filters](#upstream-filters), reputation and uptime conditions. Listener transport does not change the current TCP
upstream requirement. Settings refreshes can temporarily make eligibility
unknown. See [rotation internals](../backend/rotation.md).

`POST .../next` advances the persisted cursor and returns upstream credentials.
It is a selection operation, not a read-only preview. Established CONNECT/SOCKS
tunnels keep their upstream while they remain open.

## `GET /api/rotatingProxies`

Requires viewer or higher. Lists rotators owned by the selected workspace.

Response:

```json
{
  "rotating_proxies": [
    {
      "id": 5,
      "name": "res-good",
      "instance_id": "proxy-node-1",
      "instance_name": "Proxy Node 1",
      "instance_region": "us-east-1",
      "protocol": "http",
      "listen_protocol": "http",
      "transport_protocol": "tcp",
      "listen_transport_protocol": "tcp",
      "uptime_filter_type": "min",
      "uptime_percentage": 95,
      "filters": {"types": ["residential"], "max_response_time_ms": 800},
      "alive_proxy_count": 340,
      "listen_port": 20042,
      "auth_required": false,
      "listen_host": "2001:db8::10",
      "listen_address": "[2001:db8::10]:20042",
      "reputation_labels": ["good", "neutral"],
      "created_at": "2026-02-12T10:00:00Z"
    }
  ]
}
```

## `GET /api/rotatingProxies/traffic`

Requires viewer or higher. Returns what happened to the requests sent through
the workspace's current rotating proxies.

| Query parameter | Values | Default |
| --- | --- | --- |
| `hours` | `24` for steps of one hour, `168` for steps of six hours | `24` |

Any other value returns `400`.

```json
{
  "from": "2026-12-25T15:00:00Z",
  "to": "2026-12-26T14:37:12Z",
  "stepSeconds": 3600,
  "recentFrom": "2026-12-26T14:15:00Z",
  "monthBytes": 84000000000,
  "series": [
    {"start": "2026-12-26T14:00:00Z", "succeeded": 1628, "failed": 69}
  ],
  "rotators": [
    {
      "id": 5,
      "range": {
        "http": {
          "bytes": 529824000,
          "succeeded": 11038, "http4xx": 441, "http5xx": 39,
          "noProxy": 0, "upstreamFailed": 176, "timedOut": 110, "internalFailed": 0,
          "cancelled": 64,
          "le100": 1368, "le250": 5565, "le500": 2749, "le1000": 1092,
          "le2500": 264, "le5000": 0, "le10000": 0, "gt10000": 0
        },
        "tunnel": null
      },
      "recent": {"http": null, "tunnel": null}
    }
  ]
}
```

- `from` is the start of the current UTC step minus 23 hours, or minus 27
  six-hour steps. `range` covers everything since then.
- `recent` covers the time since `recentFrom`, the start of the previous
  quarter hour.
- `http` counts forwarded requests, `tunnel` counts `CONNECT` and SOCKS
  tunnels. A kind that was not used is `null`.
- `succeeded` counts answers with any status and opened tunnels. `http4xx` and
  `http5xx` are parts of it. The `le…` and `gt10000` fields split it by the
  milliseconds until the response headers or the opened tunnel.
- `noProxy`, `upstreamFailed`, `timedOut` and `internalFailed` add up to the
  `failed` count of `series`. `cancelled` requests are in neither count.
- Steps and rotating proxies without traffic are left out.
- `monthBytes` is the traffic of the current UTC month and includes deleted
  rotating proxies.

New counts appear within about 15 seconds. The history reaches back eight days.
[What the outcomes mean](../user-guide/dashboard.md#read-the-traffic-of-rotating-proxies)
is explained with the dashboard.

## `POST /api/rotatingProxies`

Requires operator or higher in the selected workspace.

Request:

```json
{
  "name": "res-good",
  "instance_id": "proxy-node-1",
  "protocol": "http",
  "listen_protocol": "http",
  "transport_protocol": "tcp",
  "listen_transport_protocol": "tcp",
  "uptime_filter_type": "min",
  "uptime_percentage": 95,
  "auth_required": false,
  "auth_username": "",
  "auth_password": "",
  "filters": {"types": ["residential"], "max_response_time_ms": 800},
  "reputation_labels": ["good", "neutral"]
}
```

Validation and behavior:

- `name` required, max length 120, unique per workspace.
- `instance_id` required and must be one of the currently available instances with free listener ports.
- `protocol` required and must be `http`, `https`, `socks4`, or `socks5`. Creation does not require it to be enabled in Default checker settings or have healthy upstream proxies yet.
- `auth_required=true` requires non-empty `auth_username` and `auth_password`.
- `reputation_labels` supports `good`, `neutral`, `poor`.
- Optional uptime filter requires a valid pair:
  - `uptime_filter_type`: `min` or `max`
  - `uptime_percentage`: `0..100`
- Listener port is allocated from `ROTATING_PROXY_PORT_START`..`ROTATING_PROXY_PORT_END`.

Status mapping:

- `201`: created
- `400`: validation errors
- `404`: rotator not found (delete/next)
- `409`: conflict (name exists, or no alive proxies for next)
- `503`: no available rotator ports / no available instances with free ports

An empty instances response is not solved by retrying the same `instance_id`.
Check heartbeat availability, the instance's stable identity, assigned listeners,
and port capacity. A `409` from `/next` calls for inspecting route eligibility
in that workspace.

### Upstream filters

The optional `filters` object accepts the following keys. Omitted fields and
empty lists add no condition. All configured conditions must pass. Names are
trimmed and matched case-insensitively. Responses return normalized filters.
Use `GET /api/proxyFilters` for workspace country and type names and tag IDs.

| Key | Match |
| --- | --- |
| `locations` | Up to 256 alternatives. Each requires `country` and optionally narrows it with exact `region` and/or `city` names. |
| `isps` | Any of up to 32 literal substrings of an ISP or organization name. |
| `tag_ids` | All of up to 64 existing workspace tag IDs. |
| `types` | Any of up to 32 estimated proxy types. |
| `anonymity_levels` | Any of up to 16 levels, such as `elite`, `anonymous`, or `transparent`. |
| `ports` | Any of up to 128 upstream ports from 1 to 65535. |
| `has_auth` | Boolean. True requires a username and password, false excludes such routes. |
| `max_response_time_ms` | Integer from 1 to 65535. |
| `max_check_age_minutes` | Integer from 1 to 525600. |
| `min_reputation_score` | Integer from 0 to 100. Requires a recorded overall score. |

For example, this `filters` value selects routes in Germany or Vienna with
both tags and a recent check. Substitute tag IDs from your workspace.

```json
{
  "locations": [{"country": "Germany"}, {"country": "Austria", "city": "Vienna"}],
  "tag_ids": [7, 12],
  "max_check_age_minutes": 15
}
```

## `PUT /api/rotatingProxies/{id}/filters`

Requires operator or higher. Replace the entire [upstream filters](#upstream-filters)
object for an existing listener. The following request sets a response time
limit and removes any other conditions in that object.

```json
{"filters": {"max_response_time_ms": 500}}
```

Send `{"filters": {}}` to clear the object. Missing or null `filters` return
`400`. A successful update returns `204` and takes effect at the next upstream
selection. It leaves protocol, uptime, reputation labels, port, listener
credentials and cursor unchanged. Use the list endpoint to refresh counts.

## `GET /api/rotatingProxies/instances`

Requires viewer or higher. Returns only instances that currently have free rotator listener ports.

Response:

```json
{
  "instances": [
    {
      "id": "proxy-node-1",
      "name": "Proxy Node 1",
      "region": "us-east-1",
      "port_start": 20000,
      "port_end": 20100,
      "used_ports": 12,
      "free_ports": 89,
      "total_ports": 101
    }
  ]
}
```

## `DELETE /api/rotatingProxies/{id}`

Requires operator or higher in the selected workspace.

- Success: `204 No Content`

## `POST /api/rotatingProxies/{id}/next`

Requires viewer or higher. Returns the next active managed proxy that will be
served from the selected workspace.

Response:

```json
{
  "proxy_id": 12345,
  "ip": "gateway.provider.example",
  "port": 8080,
  "username": "u",
  "password": "p",
  "has_auth": true,
  "protocol": "http"
}
```

The `ip` property may contain a provider hostname despite its compatibility name. Clients must combine an IPv6 value and port as `[ip]:port`; hostnames use `hostname:port`.
