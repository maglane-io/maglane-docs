import React, {useEffect, type ComponentProps, type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import {useLocation} from '@docusaurus/router';
import {PageMetadata} from '@docusaurus/theme-common';
import SearchPage from '@theme-original/SearchPage';

// The search plugin marks its results page with property="robots", which
// crawlers ignore, and titles it without the site name. This adds the standard
// robots tag and a full title; they come after the plugin's page so they take
// precedence. The plugin's layout also has no main landmark, so the page
// wrapper takes that role here.
export default function SearchPageWrapper(props: ComponentProps<typeof SearchPage>): ReactNode {
  const query = new URLSearchParams(useLocation().search).get('q')?.trim();

  useEffect(() => {
    const wrapper = document.getElementById('__docusaurus_skipToContent_fallback');
    wrapper?.setAttribute('role', 'main');
    return () => wrapper?.removeAttribute('role');
  }, []);

  return (
    <>
      <SearchPage {...props} />
      <PageMetadata title={query ? `Search results for "${query}"` : 'Search'} />
      <Head>
        <meta name="robots" content="noindex, follow" />
      </Head>
    </>
  );
}
