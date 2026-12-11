---
title: Try the local demo
description: "Run a self-contained Maglane demo with two local upstream proxies, send requests through one rotating listener, and watch them fail over."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Try the local demo

Maglane collects proxies from sources and imports, keeps checking which ones
work, and serves the healthy ones through stable rotating endpoints. The demo
shows that on your machine, with two local upstream proxies standing in for
real ones.

## Watch the demo {/* #video */}

import DemoVideo from '@site/src/components/DemoVideo';

<DemoVideo caption="Recorded from this demo: two crawlers share one listener, and after demo-upstream-a stops and the next check runs, fresh requests go through demo-upstream-b." />

## What the demo starts

The demo runs as a separate Docker Compose project named `maglane-demo`. It
starts:

- Maglane itself (backend, dashboard, PostgreSQL and Redis),
- two local HTTP proxies, `demo-upstream-a` and `demo-upstream-b`, standing in
  for your provider endpoints,
- `demo-target`, a small page on the Compose network that shows which upstream
  a request came through, and
- a one-time setup step that creates a demo account, imports both upstreams,
  checks them against `demo-target` and creates one rotating listener that
  requires authentication.

Everything the demo publishes is bound to `127.0.0.1`:

| What | Address |
| --- | --- |
| Dashboard | `http://127.0.0.1:5150` |
| Rotating listener (HTTP, authentication required) | `127.0.0.1:21000` |

These ports differ from a normal install (`5050`, `5656`, `20000-20100`), and
the demo uses its own container names, volumes and network, so it can run next
to a normal install. PostgreSQL, Redis and the backend API are not published.
The demo backend always uses the demo's own Redis and PostgreSQL containers:
it ignores `REDIS_URL`, `REDIS_MODE`, Redis Sentinel and password settings and
`DB_SSLMODE` exported in your shell for another installation. It also ignores
exported `PROXY_ENCRYPTION_KEY`, `JWT_SECRET`, `DB_USERNAME`, `DB_PASSWORD` and
`DB_NAME` values. The demo reads its key, JWT secret and database credentials
only from `MAGLANE_DEMO_PROXY_ENCRYPTION_KEY`, `MAGLANE_DEMO_JWT_SECRET`,
`MAGLANE_DEMO_DB_USERNAME`, `MAGLANE_DEMO_DB_PASSWORD` and
`MAGLANE_DEMO_DB_NAME`, which the installer writes to `maglane-demo/.env`.
Running the installer again copies older settings in an existing demo folder
to these names.

## Prerequisites

- Docker Desktop, or Docker Engine with Docker Compose **2.24.4 or newer**.
  The demo uses Compose's `!override` and `!reset` tags to publish only the
  ports above; earlier versions do not apply them correctly. The installer
  checks the version before it creates anything.
- Internet access to pull container images.
- Free local ports 5150 and 21000.

Check your Compose version:

```bash
docker compose version
```

## 1. Start the demo

Run the command from the directory where you want a new `maglane-demo` folder.
The installer generates throwaway secrets, starts the demo and prints the
dashboard login and the listener credentials. The first start takes a minute
or two.

<Tabs groupId="os" queryString>
<TabItem value="unix" label="macOS/Linux" default>

```bash
curl -fsSL https://maglane.io/install.sh | bash -s -- --demo
```

</TabItem>
<TabItem value="windows" label="Windows (PowerShell)">

```powershell
& ([scriptblock]::Create((irm https://maglane.io/install.ps1))) -Demo
```

</TabItem>
</Tabs>

When setup finishes, the output ends like this (your passwords differ):

```text
Maglane demo is ready.

Dashboard:  http://127.0.0.1:5150
  Email:    demo@example.com
  Password: Demo1a2b3c4d5e6f7a8b7

Rotating listener (HTTP, authentication required): 127.0.0.1:21000
  Username: demo
  Password: 0123456789abcdef01234567

Test requests went through: demo-upstream-a, demo-upstream-b
```

Running the installer again reuses the existing demo and prints the same
details. It only reuses or removes a `maglane-demo` folder that it created
itself (marked by a `.maglane-demo` file) and refuses any other existing
folder.

### Run demo commands

Run the demo's Compose commands from the `maglane-demo` folder, and pass the
demo's env file, project name and both Compose files every time, as the
installer output shows. Then a `COMPOSE_PROJECT_NAME` or `COMPOSE_FILE`
exported in your shell for another installation cannot redirect a command to
it. For example, to print the demo details again:

```bash
cd maglane-demo
docker compose --env-file .env -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml run --rm demo-seed
```

<details>
<summary>Alternative: start the demo from a clone</summary>

From a clone of [maglane-io/maglane](https://github.com/maglane-io/maglane),
create a throwaway key once, then start and seed the demo from the repository
root. The `--env-file .env.demo` option keeps the demo away from any `.env` of
a normal install in the same folder, and `-p maglane-demo` with both `-f`
files keeps exported Compose variables from redirecting the commands.

```bash
key="$(openssl rand -hex 32)"
printf 'PROXY_ENCRYPTION_KEY=%s\nMAGLANE_DEMO_PROXY_ENCRYPTION_KEY=%s\n' "$key" "$key" > .env.demo
docker compose --env-file .env.demo -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml up -d
docker compose --env-file .env.demo -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml run --rm demo-seed
```

The demo reads its key only from `MAGLANE_DEMO_PROXY_ENCRYPTION_KEY`, so a
`PROXY_ENCRYPTION_KEY` exported in your shell never reaches it. The
`PROXY_ENCRYPTION_KEY` line only satisfies the base Compose file. If your
`.env.demo` is older and has only `PROXY_ENCRYPTION_KEY`, Compose stops with
"Set MAGLANE_DEMO_PROXY_ENCRYPTION_KEY in the demo .env". Copy the key, and any
`DB_USERNAME`, `DB_PASSWORD`, `DB_NAME` and `JWT_SECRET` values the file sets,
to their `MAGLANE_DEMO_*` names with the same values, so the demo keeps its
data and the seed prints the same passwords:

```bash
for name in PROXY_ENCRYPTION_KEY JWT_SECRET DB_USERNAME DB_PASSWORD DB_NAME; do
  grep -q "^MAGLANE_DEMO_$name=" .env.demo ||
    sed -n "s/^$name=/MAGLANE_DEMO_$name=/p" .env.demo | tail -n 1 >> .env.demo
done
```

Use the same arguments for every later command in this guide; each step
shows the clone variant next to the installer one.

</details>

## 2. Send requests through the listener

Use the listener password from the setup output. The target name
`demo-target` is resolved by the upstream proxy inside the demo, not by your
machine.

```bash
export MAGLANE_PROXY='http://demo:YOUR_LISTENER_PASSWORD@127.0.0.1:21000'
for i in 1 2 3 4; do
  curl -s -x "$MAGLANE_PROXY" http://demo-target:8080/ | grep 'Served through'
done
```

Each request selects the next healthy upstream:

```text
Served through: demo-upstream-a
Served through: demo-upstream-b
Served through: demo-upstream-a
Served through: demo-upstream-b
```

Without credentials, the listener answers `407 Proxy Authentication Required`:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -x http://127.0.0.1:21000 http://demo-target:8080/
```

Sign in to the dashboard to see both upstreams under **Proxies**, their check
results, and the listener under **Rotating proxies**.

## 3. Watch fresh requests fail over

Stop one upstream:

<Tabs groupId="demo-method" queryString>
<TabItem value="installer" label="Installer (maglane-demo folder)" default>

```bash
docker compose --env-file .env -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml stop demo-upstream-a
```

</TabItem>
<TabItem value="clone" label="Clone (repository root)">

```bash
docker compose --env-file .env.demo -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml stop demo-upstream-a
```

</TabItem>
</Tabs>

Repeat the requests from step 2 every few seconds. Maglane checks the demo
upstreams once a minute. Until the next check marks `demo-upstream-a`
unhealthy, a request that selects it fails with `502 Bad Gateway`. After that
check, every fresh request goes through `demo-upstream-b`:

```text
Served through: demo-upstream-b
Served through: demo-upstream-b
Served through: demo-upstream-b
```

Start the upstream again. After its next passing check, requests alternate
between both upstreams again:

<Tabs groupId="demo-method" queryString>
<TabItem value="installer" label="Installer (maglane-demo folder)" default>

```bash
docker compose --env-file .env -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml start demo-upstream-a
```

</TabItem>
<TabItem value="clone" label="Clone (repository root)">

```bash
docker compose --env-file .env.demo -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml start demo-upstream-a
```

</TabItem>
</Tabs>

## 4. Established tunnels keep their upstream

Upstream selection applies to new requests and connections. An established
CONNECT tunnel keeps its upstream while it is open. With `curl -p`, curl opens
a CONNECT tunnel and reuses it for several URLs in one command:

```bash
curl -s -p -x "$MAGLANE_PROXY" http://demo-target:8080/ http://demo-target:8080/ http://demo-target:8080/ | grep 'Served through'
```

All three responses name the same upstream. Separate commands open separate
tunnels and alternate. Do not expect the same upstream for a browser context
or a login session; plan for a fresh connection to use another upstream. The
[rotation internals](../backend/rotation.md) explain how selection works.

## 5. Use the listener from a crawler

Point a crawler at the same listener address. The
[Scrapy recipe](../integrations/scrapy.md) is tested against this demo.

## Leave the demo

The demo is for trying Maglane only. Nothing carries over to a normal install.
Remove its containers, volumes and network.

<Tabs groupId="demo-method" queryString>
<TabItem value="installer" label="Installer (maglane-demo folder)" default>

Run this from the `maglane-demo` folder. It also deletes the folder:

```bash
docker compose --env-file .env -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml down -v
cd .. && rm -rf maglane-demo
```

</TabItem>
<TabItem value="clone" label="Clone (repository root)">

Run this from the repository root. It also deletes `.env.demo`:

```bash
docker compose --env-file .env.demo -p maglane-demo -f docker-compose.yml -f docker-compose.demo.yml down -v
rm .env.demo
```

</TabItem>
</Tabs>

This removes only resources of the `maglane-demo` project. Then follow the
[quick start](quick-start.md) to install Maglane and import your own provider
endpoints or proxy lists.

## What the demo changes, and what it does not

- The demo account and listener passwords are throwaway values derived from
  the key in `maglane-demo/.env`.
- The demo's checks use only `demo-target` as judge. Public proxy discovery
  and development fixtures stay off.
- The two demo upstreams are ordinary proxies with internet access, like a
  provider endpoint would be. The listener requires authentication and is only
  reachable from your machine.
- A normal install keeps its defaults. The demo settings live only in
  `docker-compose.demo.yml`.

## Need help setting up?

Get 15 minutes of setup help by opening a
[setup-help discussion](https://github.com/maglane-io/maglane/discussions/new?category=setup-help)
and sharing what you want to route. For quick questions, join
[Discord](https://discord.gg/7FWAGXzhkC).
