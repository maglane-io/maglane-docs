import React, {type ReactNode} from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import {PageMetadata} from '@docusaurus/theme-common';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import type {Props} from '@theme/NotFound/Content';

const destinations = [
  {to: '/', label: 'Documentation home', text: 'Start from the overview and pick a path.'},
  {to: '/getting-started/quick-start/', label: 'Quick start', text: 'Install Maglane with Docker Compose.'},
  {to: '/learn/', label: 'Learn Maglane', text: 'A guided first afternoon with the dashboard.'},
  {to: '/api/rest-overview/', label: 'REST API', text: 'Endpoints, authentication, and errors.'},
  {to: '/operations/troubleshooting/', label: 'Troubleshooting', text: 'Fix common setup and runtime problems.'},
];

// A 404 that keeps the reader on the site: it is not indexed, and it links to
// the pages people most often look for.
export default function NotFoundContent({className}: Props): ReactNode {
  return (
    <main className={clsx('container margin-vert--xl', className)}>
      <PageMetadata title="Page not found" />
      <Head>
        <meta name="robots" content="noindex, follow" />
      </Head>
      <div className="row">
        <div className="col col--8 col--offset-2 markdown">
          <Heading as="h1">Page not found</Heading>
          <p>
            This page does not exist or has moved. Use the search box at the top
            of the page, or try one of these pages:
          </p>
          <div className="docs-paths">
            {destinations.map((item) => (
              <Link key={item.to} className="docs-path" to={item.to}>
                <h2>{item.label}</h2>
                <p>{item.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
