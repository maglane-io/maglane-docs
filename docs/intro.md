---
sidebar_label: Introduction
title: Self-hosted proxy scraper, checker and rotator
sidebar_position: 1
slug: /
hide_table_of_contents: true
description: "Documentation for Maglane, the self-hosted proxy scraper, checker and rotator: scrape or import proxies, keep checking them, and use the healthy ones."
---

import Link from '@docusaurus/Link';

# Understand your proxy pool with Maglane

Maglane is a self-hosted proxy scraper, checker and rotator. You give it proxy
addresses or webpages that list them. It checks those proxies repeatedly,
records the results, and lets your applications connect through a rotating
selection of healthy routes.
Multiple clients can share one rotating listener: each fresh request or
connection picks the next healthy upstream, while an established CONNECT or
SOCKS tunnel keeps its upstream until it closes. The web dashboard and API
manage the same workspace resources.

<div className="docs-paths">
  <Link className="docs-path" to="/getting-started/demo/">
    <h2>Try the local demo</h2>
    <p>Start a self-contained Compose stack with two local upstreams and one rotating listener, then watch fresh requests fail over.</p>
    <span className="docs-path__action">Start the demo →</span>
  </Link>
  <Link className="docs-path" to="/learn/">
    <h2>Learn Maglane</h2>
    <p>A guided afternoon for a first-time user. Learn the terms, import a route, read a check, and connect through a rotator.</p>
    <span className="docs-path__action">Follow the learning path →</span>
  </Link>
  <Link className="docs-path" to="/getting-started/quick-start/">
    <h2>Install Maglane</h2>
    <p>Run the installer, open the dashboard, create your first account, and check that every service is ready.</p>
    <span className="docs-path__action">Open the quick start →</span>
  </Link>
</div>

## Find the right guide for you

| You want to… | Read |
| --- | --- |
| Try rotation and failover locally in two minutes | [Try the local demo](getting-started/demo.md) |
| Install Maglane with Docker Compose | [Quick start](getting-started/quick-start.md) and [installation](getting-started/installation.md) |
| Route a Scrapy spider through one listener | [Route Scrapy through Maglane](integrations/scrapy.md) |
| Understand proxies and the parts of Maglane | [How Maglane works](learn/how-maglane-works.md) |
| Learn by doing | [Your first proxy workflow](learn/first-proxy.md) |
| Add sources, tags, and alerts | [Build a pool that maintains itself](learn/automate-a-pool.md) |
| Explain an empty pool or an unknown health result | [Observe and troubleshoot](learn/observe-and-troubleshoot.md) |
| Migrate from Scrapoxy or mubeng | <a href="https://maglane.io/blog/">Maglane blog</a> |
| Understand the implementation | [Backend internals](backend/index.md) and [architecture](reference/architecture.md) |
| Look up a term | [Glossary](learn/glossary.md) |
| Get a quick answer | [FAQ](faq.md) |
| Add location, reputation, or source discovery | [Plugins](/plugins/) |
| Look up a field or endpoint | [Configuration](reference/configuration.md), [environment variables](reference/environment-variables.md), or [REST API](api/rest-overview.md) |
| Run a server for other people | [Deployment](operations/deployment.md), [security](operations/security.md), and [backups](operations/backup-and-recovery.md) |

## The whole workflow

```mermaid
flowchart TD
    accTitle: The Maglane workflow
    accDescr: Provider endpoints, proxy lists, or public sources become checked workspace routes. Multiple crawlers reach targets through a shared Maglane rotating listener and eligible healthy upstreams.
    Input["Provider endpoints, proxy lists, or public sources"] --> Import["Maglane imports routes into a workspace"]
    Import --> Check["Workers test routes through judges"]
    Check --> History["Save workspace check results"]
    History --> UI["Inspect health in the dashboard"]
    History --> Pool["Select eligible healthy routes"]
    AppA["Crawler A"] --> Listener["Maglane rotating listener"]
    AppB["Crawler B"] --> Listener
    Listener --> Pool
    Pool --> Target["Upstream proxy connects to your target"]
```

Maglane works with proxies you supply or discover. A successful import only
means Maglane accepted the route. A successful check means it passed a
particular workspace's validation at that time. Neither guarantees that every
target website will accept traffic through it.

## Need help setting up?

Get 15 minutes of setup help by opening a
[setup-help discussion](https://github.com/maglane-io/maglane/discussions/new?category=setup-help)
and sharing what you want to route. For quick questions, join
[Discord](https://discord.gg/7FWAGXzhkC).

The code lives in the [maglane-io repositories](https://github.com/maglane-io)
(main repository and issue tracker at
[maglane-io/maglane](https://github.com/maglane-io/maglane)). The
[backend code map](backend/code-map.md) explains which repository and package
owns each part.
