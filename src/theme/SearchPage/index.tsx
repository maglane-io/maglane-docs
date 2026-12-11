import React, {useEffect, type ComponentProps, type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import SearchPage from '@theme-original/SearchPage';

// The search plugin marks its results page with property="robots", which
// crawlers ignore, so this adds the standard robots tag. Its layout also has
// no main landmark, so the page wrapper takes that role here.
export default function SearchPageWrapper(props: ComponentProps<typeof SearchPage>): ReactNode {
  useEffect(() => {
    const wrapper = document.getElementById('__docusaurus_skipToContent_fallback');
    wrapper?.setAttribute('role', 'main');
    return () => wrapper?.removeAttribute('role');
  }, []);

  return (
    <>
      <Head>
        <title>Search | Maglane Docs</title>
        <meta name="robots" content="noindex, follow" />
      </Head>
      <SearchPage {...props} />
    </>
  );
}
