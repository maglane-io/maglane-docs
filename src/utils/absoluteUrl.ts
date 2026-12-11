// Turns a site path such as /docs/learn into the canonical absolute URL with
// the trailing slash the site uses (trailingSlash: true), so structured data
// never points at a URL that redirects.
export function absoluteUrl(siteUrl: string, path: string): string {
  const url = new URL(path, siteUrl);
  if (!url.pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(url.pathname)) {
    url.pathname += '/';
  }
  return url.toString();
}
