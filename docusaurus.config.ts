import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// Cloudflare Web Analytics, like the website. The beacon is added to every
// page only when a token is set at build time (CLOUDFLARE_BEACON_TOKEN, or the
// website's VITE_CLOUDFLARE_BEACON_TOKEN); scripts/deploy-gh-pages.sh reads it
// from an untracked .env. The beacon counts client-side route changes on its
// own (it follows the History API); its "spa" option only turns that off.
const cloudflareBeaconToken = (
  process.env.CLOUDFLARE_BEACON_TOKEN ||
  process.env.VITE_CLOUDFLARE_BEACON_TOKEN ||
  ''
).trim();

const config: Config = {
  title: 'Maglane Docs',
  tagline: 'Documentation for Maglane, the self-hosted proxy manager',
  favicon: 'img/favicon.ico',
  headTags: [
    {tagName: 'link', attributes: {rel: 'icon', type: 'image/svg+xml', href: '/docs/img/favicon.svg'}},
    {tagName: 'link', attributes: {rel: 'icon', type: 'image/png', sizes: '192x192', href: '/docs/img/icon-192.png'}},
    {tagName: 'link', attributes: {rel: 'icon', type: 'image/png', sizes: '48x48', href: '/docs/img/favicon-48x48.png'}},
    {tagName: 'link', attributes: {rel: 'apple-touch-icon', href: '/docs/img/apple-touch-icon.png'}},
  ],
  scripts: cloudflareBeaconToken
    ? [
        {
          src: 'https://static.cloudflareinsights.com/beacon.min.js',
          defer: true,
          'data-cf-beacon': JSON.stringify({token: cloudflareBeaconToken}),
        },
      ]
    : [],

  future: {
    v4: true,
    // default-v2 (VcsGitEager) keys files by absolute path while plugin-sitemap
    // passes relative sourceFilePath, resulting in missing <lastmod> entries.
    experimental_vcs: 'default-v1',
  },

  url: 'https://maglane.io',
  baseUrl: '/docs/',
  trailingSlash: true,

  organizationName: 'maglane-io',
  projectName: 'maglane-docs',

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },
  themes: ['@docusaurus/theme-mermaid'],
  clientModules: ['./src/fonts.ts'],

  plugins: [
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: [
          {from: '/learn/how-magpie-works', to: '/learn/how-maglane-works/'},
        ],
      },
    ],
  ],

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          editUrl: 'https://github.com/maglane-io/maglane-docs/tree/main/',
        },
        blog: false,
        sitemap: {
          lastmod: 'date',
          changefreq: null,
          priority: null,
          ignorePatterns: ['/docs/installation/'],
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/maglane-social-card.jpg',
    metadata: [
      {name: 'robots', content: 'index, follow, max-image-preview:large'},
      {property: 'og:site_name', content: 'Maglane'},
      {property: 'og:type', content: 'website'},
      {property: 'og:image:type', content: 'image/jpeg'},
      {property: 'og:image:width', content: '1200'},
      {property: 'og:image:height', content: '630'},
      {property: 'og:image:alt', content: 'Maglane: collect, check and rotate proxies on your own servers'},
      {name: 'twitter:image:alt', content: 'Maglane: collect, check and rotate proxies on your own servers'},
    ],
    colorMode: {
      respectPrefersColorScheme: true,
    },
    mermaid: {
      // Docs diagrams use the palette in src/theme/Mermaid/diagramTheme.ts;
      // these built-in themes only apply to the stock renderer.
      theme: {light: 'neutral', dark: 'dark'},
      options: {
        fontFamily: "'Geist Variable', 'Segoe UI', sans-serif",
        // Wider labels and tighter spacing keep long top-down flowcharts
        // readable without scrolling past one or two steps at a time.
        flowchart: {
          wrappingWidth: 260,
          nodeSpacing: 30,
          rankSpacing: 30,
        },
        // Narrower lanes and wrapped messages keep sequence diagrams close to
        // the column width, so they are not scaled down until the text is tiny.
        sequence: {
          diagramMarginX: 8,
          diagramMarginY: 8,
          actorMargin: 24,
          width: 120,
          height: 44,
          boxMargin: 8,
          messageMargin: 32,
          mirrorActors: false,
          wrap: true,
          messageFontSize: 14,
          noteFontSize: 14,
          actorFontSize: 14,
        },
      },
    },
    navbar: {
      title: 'Maglane',
      logo: {
        alt: 'Maglane Docs Logo',
        src: 'img/maglane-logo.svg',
        srcDark: 'img/maglane-logo-dark.svg',
      },
      items: [
        {
          to: '/learn/',
          label: 'Learn Maglane',
          position: 'left',
        },
        {
          to: '/backend/',
          label: 'Backend internals',
          position: 'left',
        },
        {
          // Same site as the docs: open in this tab, without the external-link icon.
          href: 'https://maglane.io/blog/',
          html: 'Blog',
          target: '_self',
          position: 'left',
        },
        {
          href: 'https://maglane.io/',
          html: 'Website',
          target: '_self',
          position: 'right',
        },
        {
          href: 'https://github.com/maglane-io',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Docs',
          items: [
            {
              label: 'Introduction',
              to: '/',
            },
            {
              label: 'Learning path',
              to: '/learn/',
            },
            {
              label: 'Backend internals',
              to: '/backend/',
            },
            {
              label: 'Installation',
              to: '/getting-started/installation/',
            },
            {
              label: 'Local demo',
              to: '/getting-started/demo/',
            },
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'Setup help',
              href: 'https://github.com/maglane-io/maglane/discussions/new?category=setup-help',
            },
            {
              label: 'Discord',
              href: 'https://discord.gg/7FWAGXzhkC',
            },
          ],
        },
        {
          title: 'More',
          items: [
            {
              label: 'Main Website',
              href: 'https://maglane.io/',
            },
            {
              label: 'Blog',
              href: 'https://maglane.io/blog/',
            },
            {
              label: 'GitHub',
              href: 'https://github.com/maglane-io',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Maglane Contributors. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
