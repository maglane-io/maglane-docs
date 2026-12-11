import React, {type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {PageMetadata} from '@docusaurus/theme-common';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {absoluteUrl} from '@site/src/utils/absoluteUrl';

// The stock page metadata, plus og:type article and a TechArticle description
// of the page for search engines. The docs home also describes the site.
export default function DocItemMetadata(): ReactNode {
  const {metadata, frontMatter, assets} = useDoc();
  const {siteConfig} = useDocusaurusContext();
  const image = assets.image ?? frontMatter.image ?? siteConfig.themeConfig.image;
  const imageUrl = absoluteUrl(siteConfig.url, useBaseUrl(String(image)));
  const pageUrl = absoluteUrl(siteConfig.url, metadata.permalink);
  const homeUrl = absoluteUrl(siteConfig.url, useBaseUrl('/'));
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: metadata.title,
    description: metadata.description,
    url: pageUrl,
    mainEntityOfPage: pageUrl,
    image: imageUrl,
    inLanguage: 'en',
    ...(metadata.lastUpdatedAt && {dateModified: new Date(metadata.lastUpdatedAt).toISOString()}),
    author: {'@type': 'Organization', name: 'Maglane Contributors', url: 'https://maglane.io/'},
    publisher: {'@type': 'Organization', name: 'Maglane', url: 'https://maglane.io/'},
    isPartOf: {'@type': 'WebSite', name: 'Maglane Docs', url: homeUrl},
    about: {
      '@type': 'SoftwareApplication',
      name: 'Maglane',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Linux, macOS, Windows (Docker)',
      url: 'https://maglane.io/',
    },
  };
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Maglane Docs',
    url: homeUrl,
    inLanguage: 'en',
    description: siteConfig.tagline,
    publisher: {'@type': 'Organization', name: 'Maglane', url: 'https://maglane.io/'},
  };
  return (
    <>
      <PageMetadata
        title={metadata.title}
        description={metadata.description}
        keywords={frontMatter.keywords}
        image={assets.image ?? frontMatter.image}
      />
      <Head>
        <meta property="og:type" content="article" />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
        {pageUrl === homeUrl && (
          <script type="application/ld+json">{JSON.stringify(website)}</script>
        )}
      </Head>
    </>
  );
}
