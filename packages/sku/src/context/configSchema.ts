import Validator from 'fastest-validator';

const validator = new (Validator as unknown as typeof Validator.default)();

const languagesToCompile = {
  optional: true,
  type: 'array',
  items: [
    { type: 'string' },
    {
      type: 'object',
      strict: true,
      props: {
        name: { type: 'string' },
        extends: { type: 'string', optional: true },
      },
    },
  ],
};

const languagesToRender = {
  optional: true,
  type: 'array',
  items: [{ type: 'string' }],
};

const setupFiles = [
  { type: 'string', optional: true },
  { type: 'array', items: 'string', optional: true },
];

const routes = {
  type: 'array',
  items: [
    { type: 'string' },
    {
      type: 'object',
      props: {
        route: {
          type: 'string',
        },
        name: {
          type: 'string',
          optional: true,
        },
        entry: {
          type: 'string',
          optional: true,
        },
        languages: languagesToRender,
      },
    },
  ],
};

const cspReportToTuple = {
  type: 'tuple',
  items: [
    {
      type: 'string',
      pattern: /^[0-9A-Za-z._-]+$/,
    },
    { type: 'url' },
  ],
} as const;
const cspReportTo = [cspReportToTuple, ...cspReportToTuple.items].map(
  (schema) => ({ ...schema, optional: true }),
);

export default validator.compile({
  buildType: {
    type: 'enum',
    values: ['ssr', 'static'],
    optional: true,
  },
  clientEntry: {
    type: 'string',
  },
  renderEntry: {
    type: 'string',
  },
  serverEntry: {
    type: 'string',
  },
  routesEntry: {
    type: 'string',
  },
  libraryEntry: {
    type: 'string',
    optional: true,
  },
  routes,
  sites: {
    type: 'array',
    items: [
      { type: 'string' },
      {
        type: 'object',
        props: {
          name: { type: 'string' },
          host: { type: 'string', optional: true },
          routes: { ...routes, optional: true },
          languages: languagesToRender,
        },
      },
    ],
  },
  environments: {
    type: 'array',
    items: 'string',
  },
  transformOutputPath: {
    type: 'function',
  },
  srcPaths: {
    type: 'array',
    items: 'string',
    min: 1,
  },
  compilePackages: {
    type: 'array',
    items: 'string',
  },
  hosts: {
    type: 'array',
    items: 'string',
  },
  port: {
    type: 'number',
  },
  serverPort: {
    type: 'number',
  },
  target: {
    type: 'string',
  },
  setupTests: [
    {
      type: 'string',
      optional: true,
    },
    {
      type: 'array',
      items: 'string',
      optional: true,
    },
    {
      type: 'object',
      strict: true,
      optional: true,
      props: {
        dom: setupFiles,
        node: setupFiles,
      },
    },
  ],
  initialPath: {
    type: 'string',
    optional: true,
  },
  public: {
    type: 'string',
  },
  publicPath: {
    type: 'string',
  },
  polyfills: {
    type: 'array',
    items: 'string',
  },
  entrySideEffects: {
    type: 'array',
    items: 'string',
  },
  libraryName: {
    type: 'string',
    optional: true,
  },
  libraryFile: {
    type: 'string',
    optional: true,
  },
  dangerouslySetWebpackConfig: {
    type: 'function',
  },
  dangerouslySetESLintConfig: {
    type: 'function',
  },
  dangerouslySetTSConfig: {
    type: 'function',
  },
  dangerouslySetViteConfig: {
    type: 'function',
    optional: true,
  },
  dangerouslySetVitestConfig: {
    type: 'function',
  },
  dangerouslySetVitePlugins: {
    type: 'array',
    items: [{ type: 'object' }],
  },
  eslintIgnore: {
    type: 'array',
    items: {
      type: 'string',
    },
    optional: true,
  },
  supportedBrowsers: {
    type: 'array',
    items: {
      type: 'string',
    },
  },
  sourceMapsProd: {
    type: 'boolean',
  },
  displayNamesProd: {
    type: 'boolean',
  },
  cspEnabled: { type: 'boolean' },
  cspDelivery: { type: 'enum', values: ['tag', 'header'] },
  cspExtraScriptSrcHosts: {
    type: 'array',
    items: { type: 'string' },
  },
  cspReportTo,
  cspReportOnlyEnabled: { type: 'boolean' },
  cspReportOnlyExtraScriptSrcHosts: {
    type: 'array',
    items: { type: 'string' },
    optional: true,
  },
  cspReportOnlyReportTo: cspReportTo,
  csp: { type: 'object', optional: true },
  expressTrustProxy: {
    type: 'boolean',
    optional: true,
  },
  distSubfolders: {
    type: 'boolean',
  },
  httpsDevServer: {
    type: 'boolean',
  },
  devServerMiddleware: {
    type: 'string',
    optional: true,
  },
  languages: languagesToCompile,
  skipPackageCompatibilityCompilation: {
    type: 'array',
    items: { type: 'string' },
  },
  externalizeNodeModules: {
    type: 'boolean',
  },
  pathAliases: {
    type: 'record',
    key: { type: 'string' },
    value: { type: 'string' },
    optional: true,
  },
});
