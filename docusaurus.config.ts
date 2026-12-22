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

// Geist and Geist Mono (SIL OFL, static/fonts/LICENSE-Geist.txt), the
// typefaces of the Maglane dashboard, Latin subsets only. They are declared in
// the page head with stable URLs, so the body font can be preloaded and is
// usually ready before the first paint instead of swapping in afterwards.
const latinRange =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const latinExtRange =
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF';
const fontFace = (family: string, file: string, range: string) =>
  `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:100 900;` +
  `src:url(/docs/fonts/${file}) format('woff2-variations');unicode-range:${range}}`;
const fontFaces = [
  fontFace('Geist Variable', 'geist-latin-ext-wght-normal.woff2', latinExtRange),
  fontFace('Geist Variable', 'geist-latin-wght-normal.woff2', latinRange),
  fontFace('Geist Mono Variable', 'geist-mono-latin-wght-normal.woff2', latinRange),
].join('');

const config: Config = {
  title: 'Maglane Docs',
  tagline: 'Documentation for Maglane, the self-hosted proxy scraper, checker and rotator',
  favicon: 'img/favicon.ico',
  headTags: [
    {
      tagName: 'link',
      attributes: {
        rel: 'preload',
        href: '/docs/fonts/geist-latin-wght-normal.woff2',
        as: 'font',
        type: 'font/woff2',
        crossorigin: 'anonymous',
      },
    },
    {tagName: 'style', attributes: {}, innerHTML: fontFaces},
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
  baseUrlIssueBanner: false,
  onBrokenAnchors: 'throw',

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },
  themes: [
    '@docusaurus/theme-mermaid',
    [
      // Offline search: the index is built with the site, so it needs no
      // crawler or third-party service.
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: 'filename',
        indexBlog: false,
        docsRouteBasePath: '/',
        highlightSearchTermsOnTargetPage: false,
        explicitSearchResultPath: true,
        searchBarShortcutHint: true,
        // Desktop doc pages show the search box in the left sidebar, so its
        // results open to the right.
        searchBarPosition: 'left',
      },
    ],
  ],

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
          showLastUpdateTime: true,
        },
        blog: false,
        sitemap: {
          lastmod: 'date',
          changefreq: null,
          priority: null,
          ignorePatterns: ['/docs/installation/', '/docs/search/'],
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
      // Indexing is the default; this only allows large image previews, so the
      // 404 page can still add noindex.
      {name: 'robots', content: 'max-image-preview:large'},
      {property: 'og:site_name', content: 'Maglane'},
      // Doc pages replace this with article (src/theme/DocItem/Metadata).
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
        alt: '',
        src: 'img/maglane-logo.svg',
        srcDark: 'img/maglane-logo-dark.svg',
      },
      items: [
        // These never show as active: the sidebar already marks the current
        // section, and the search index would otherwise list the section
        // twice in each result's path ("Backend internals › Backend internals").
        {
          to: '/learn/',
          label: 'Learn Maglane',
          position: 'left',
          activeBaseRegex: '^$',
        },
        {
          to: '/backend/',
          label: 'Backend internals',
          position: 'left',
          activeBaseRegex: '^$',
        },
        {
          // Same site as the docs: open in this tab, without the external-link icon.
          href: 'https://maglane.io/blog/',
          html: 'Blog',
          target: '_self',
          // Keep the referrer for the website's analytics.
          rel: 'noopener',
          position: 'left',
        },
        {
          type: 'search',
          position: 'right',
        },
        {
          href: 'https://maglane.io/',
          html: 'Website',
          target: '_self',
          rel: 'noopener',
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
            {
              label: 'REST API',
              to: '/api/rest-overview/',
            },
            {
              label: 'FAQ',
              to: '/faq/',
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
              // Same site as the docs: open in this tab, without the external-link icon.
              html: '<a class="footer__link-item" href="https://maglane.io/">Website</a>',
            },
            {
              html: '<a class="footer__link-item" href="https://maglane.io/blog/">Blog</a>',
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
      additionalLanguages: ['bash', 'batch', 'http', 'ini', 'powershell'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
