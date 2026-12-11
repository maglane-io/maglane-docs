import React, {type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import type {Props} from '@theme/DocBreadcrumbs/StructuredData';
import {absoluteUrl} from '@site/src/utils/absoluteUrl';

// The stock BreadcrumbList uses each item's raw href, which lacks the trailing
// slash and so points at a redirect, and it leaves out the docs home. This one
// starts at the docs home and only lists crumbs that are real pages.
export default function DocBreadcrumbsStructuredData({breadcrumbs}: Props): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  const homeUrl = absoluteUrl(siteConfig.url, useBaseUrl('/'));
  const crumbs = [
    {name: 'Maglane Docs', url: homeUrl},
    ...breadcrumbs
      .filter((crumb) => crumb.href)
      .map((crumb) => ({name: crumb.label, url: absoluteUrl(siteConfig.url, crumb.href!)}))
      .filter((crumb) => crumb.url !== homeUrl),
  ];
  // A breadcrumb trail needs at least two entries; the docs home has one.
  if (crumbs.length < 2) {
    return null;
  }
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
  return (
    <Head>
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
    </Head>
  );
}
