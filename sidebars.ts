import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  docsSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Learn Maglane',
      link: {type: 'doc', id: 'learn/index'},
      items: [
        'learn/how-maglane-works',
        'learn/first-proxy',
        'learn/automate-a-pool',
        'learn/observe-and-troubleshoot',
        'learn/glossary',
      ],
    },
    {
      type: 'category',
      label: 'Getting started',
      link: {
        type: 'generated-index',
        title: 'Getting started with Maglane',
        slug: '/getting-started/',
        description:
          'Try the local demo, install Maglane with Docker Compose, sign in for the first time, and keep your installation up to date.',
      },
      items: [
        'getting-started/quick-start',
        'getting-started/demo',
        'getting-started/installation',
        'getting-started/first-login',
        'getting-started/local-development',
        'getting-started/updating',
        'getting-started/upgrade-to-maglane',
      ],
    },
    {
      type: 'category',
      label: 'User guide',
      link: {
        type: 'generated-index',
        title: 'Maglane user guide',
        slug: '/user-guide/',
        description:
          'Use the Maglane dashboard: workspaces, proxies, rotating proxy listeners, scraping sources, the checker and judges, alerts, and account and admin settings.',
      },
      items: [
        'user-guide/navigation',
        'user-guide/dashboard',
        'user-guide/workspaces',
        'user-guide/alerts',
        'user-guide/proxies',
        'user-guide/rotating-proxies',
        'user-guide/scraping-sources',
        'user-guide/checker-and-judges',
        'user-guide/account',
        'user-guide/admin',
      ],
    },
    {
      type: 'category',
      label: 'Plugins',
      link: {
        type: 'generated-index',
        title: 'Maglane plugins',
        slug: '/plugins/',
        description:
          'Optional plugins that enrich proxies with GeoLite and IPGeolocation.io location data, AbuseIPDB reputation, and SearXNG source discovery.',
      },
      items: [
        'user-guide/geolite',
        'user-guide/abuseipdb',
        'user-guide/ipgeolocation',
        'user-guide/searxng',
      ],
    },
    {
      type: 'category',
      label: 'Integrations',
      link: {
        type: 'generated-index',
        title: 'Maglane integrations',
        slug: '/integrations/',
        description:
          'Connect crawlers and HTTP clients to a Maglane rotating proxy listener.',
      },
      items: ['integrations/scrapy'],
    },
    {
      type: 'category',
      label: 'Backend internals',
      link: {type: 'doc', id: 'backend/index'},
      items: [
        'backend/startup-and-lifecycle',
        'backend/api-and-workspaces',
        'backend/import-and-scraping',
        'backend/queue-and-leases',
        'backend/checker',
        'backend/results-and-storage',
        'backend/rotation',
        'backend/background-jobs',
        'backend/code-map',
      ],
    },
    {
      type: 'category',
      label: 'Reference',
      link: {
        type: 'generated-index',
        title: 'Maglane reference',
        slug: '/reference/',
        description:
          'Look up Maglane architecture, settings.json configuration, environment variables, runtime jobs, and data storage.',
      },
      items: [
        'reference/architecture',
        'reference/configuration',
        'reference/environment-variables',
        'reference/runtime-jobs',
        'reference/data-storage',
      ],
    },
    {
      type: 'category',
      label: 'API',
      link: {type: 'doc', id: 'api/rest-overview'},
      items: [
        'api/authentication',
        'api/rest-auth-and-user',
        'api/rest-workspaces',
        'api/rest-alerts',
        'api/rest-notifications',
        'api/rest-proxies',
        'api/rest-rotating-proxies',
        'api/rest-scraping-sources',
        'api/rest-admin-and-system',
        'api/graphql',
        'api/errors',
      ],
    },
    {
      type: 'category',
      label: 'Operations',
      link: {
        type: 'generated-index',
        title: 'Operating Maglane',
        slug: '/operations/',
        description:
          'Run Maglane for other people: production deployment, performance validation, security, troubleshooting, and backups.',
      },
      items: [
        'operations/deployment',
        'operations/performance-validation',
        'operations/security',
        'operations/troubleshooting',
        'operations/backup-and-recovery',
      ],
    },
    {
      type: 'category',
      label: 'Contributing',
      link: {type: 'doc', id: 'contributing/contributing'},
      items: [
        'contributing/testing',
        'contributing/docs',
      ],
    },
    'faq',
  ],
};

export default sidebars;
