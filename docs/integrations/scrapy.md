---
title: Route Scrapy through Maglane
description: "Send every Scrapy request through one Maglane rotating listener, verify which upstream served it, and handle failover and HTTPS tunnel reuse."
---

# Route Scrapy through Maglane

Your Scrapy project talks to one Maglane rotating listener; Maglane checks the
upstream proxies behind it and selects a healthy one for each new request or
connection. When an upstream fails its check, new requests stop using it, and
the spider needs no change.

This recipe was tested with Scrapy 2.20.0 and Python 3.13 against the
[local demo](../getting-started/demo.md). Every command and output below comes
from that run.

## What you need

- A rotating listener that requires authentication. The
  [local demo](../getting-started/demo.md) creates one on `127.0.0.1:21000`.
  For your own install, create one under **Rotating proxies** (see
  [rotating proxies](../user-guide/rotating-proxies.md)).
- The listener URL with its credentials, kept out of your code:

```bash
export MAGLANE_PROXY='http://demo:YOUR_LISTENER_PASSWORD@127.0.0.1:21000'
```

Scrapy moves the credentials from the proxy URL into a `Proxy-Authorization`
header for the listener. In the test run, the demo target received no
`Proxy-Authorization` header.

## 1. Add a downloader middleware

Add this file to your project, for example as `crawler/maglane.py`:

```python
import os


class MaglaneProxyMiddleware:
    """Send every request through a Maglane rotating listener."""

    def __init__(self, proxy_url):
        self.proxy_url = proxy_url

    @classmethod
    def from_crawler(cls, crawler):
        proxy_url = crawler.settings.get("MAGLANE_PROXY") or os.environ.get("MAGLANE_PROXY")
        if not proxy_url:
            # Stop instead of silently sending requests without the proxy.
            raise RuntimeError("Set MAGLANE_PROXY to the Maglane listener URL")
        return cls(proxy_url)

    def process_request(self, request, spider=None):
        # A proxy set on a single request still wins.
        request.meta.setdefault("proxy", self.proxy_url)
```

Enable it in `settings.py`. Priority 350 runs it before Scrapy's built-in
`HttpProxyMiddleware` (750), which then applies the proxy and credentials:

```python
DOWNLOADER_MIDDLEWARES = {
    "crawler.maglane.MaglaneProxyMiddleware": 350,
}
```

If `MAGLANE_PROXY` is missing, the crawl stops with an error before it sends
any request, so a misconfigured job never connects to sites directly. The
startup log lists `crawler.maglane.MaglaneProxyMiddleware` under "Enabled
downloader middlewares".

## 2. Check which upstream served each request

The demo target reports the upstream that connected to it. This spider sends
four requests:

```python
import scrapy


class DemoSpider(scrapy.Spider):
    name = "demo"

    async def start(self):
        for number in range(4):
            yield scrapy.Request("http://demo-target:8080/", dont_filter=True, cb_kwargs={"number": number})

    def parse(self, response, number):
        served = response.text.splitlines()[1].removeprefix("Served through: ")
        yield {"request": number, "served": served}
```

`async def start()` needs Scrapy 2.13 or newer; on older versions, name the
method `start_requests` and drop `async`.

```bash
scrapy crawl demo -s CONCURRENT_REQUESTS=1 -O -:jsonlines
```

```text
{"request": 0, "served": "demo-upstream-a"}
{"request": 1, "served": "demo-upstream-b"}
{"request": 2, "served": "demo-upstream-a"}
{"request": 3, "served": "demo-upstream-b"}
```

Plain HTTP requests through the listener each get a new selection, even when
Scrapy keeps its connection to the listener open.

## 3. HTTPS: one tunnel, one upstream

For an `https://` URL, Scrapy opens a CONNECT tunnel through the listener and
reuses it for further requests to the same site. An established tunnel keeps
its upstream, so those requests go through the same upstream until the
connection closes. In the test run, six requests to one HTTPS site used a
single tunnel through one upstream.

When requests to the same site should spread across upstreams, ask the site to
close the connection after each response:

```python
yield scrapy.Request(url, headers={"Connection": "close"})
```

With that header, the same six requests opened six tunnels, three through each
demo upstream. This costs a new TCP and TLS handshake per request. Do not rely
on any particular upstream for a login session or a sequence of requests:
plan for a fresh connection to use another upstream.

## 4. Failover and retries

When an upstream stops working, Maglane stops selecting it after its next
failed check. Until then, a request that selects it fails with
`502 Bad Gateway`. Scrapy's retry middleware retries 502 responses by default,
and a retried request gets a new selection.

In the demo, with `demo-upstream-a` stopped just before the crawl, the default
two retries rescued five of six requests; the sixth hit the stopped upstream on
all three attempts. Raise the retry budget for scheduled jobs that should ride
out that window:

```python
RETRY_TIMES = 5
```

How long the window lasts depends on the workspace check interval: one minute
in the demo. See [checker and judges](../user-guide/checker-and-judges.md) to
tune checks for your own pool.

## Run it on a schedule

Keep `MAGLANE_PROXY` in the scheduler's secret store or environment, not in
the repository. Several crawlers and jobs can share the same listener, or use
one listener each when you want separate credentials or separate filters per
job.
