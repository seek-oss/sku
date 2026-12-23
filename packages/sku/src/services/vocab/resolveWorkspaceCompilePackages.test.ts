import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { createFixture } from 'fs-fixture';
import { describe, expect, it } from 'vitest';

import { resolveWorkspaceCompilePackages } from './resolveWorkspaceCompilePackages.js';

const toJson = (value: Record<string, unknown>) =>
  `${JSON.stringify(value, null, 2)}\n`;

describe('resolveWorkspaceCompilePackages', () => {
  it('resolves symlinked workspace packages including packages without a ./package.json export', async () => {
    await using fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'packages/shared/package.json': toJson({
        name: '@my-org/shared',
        exports: {
          '.': './src/index.ts',
          './package.json': './package.json',
        },
      }),
      'apps/web/package.json': toJson({
        name: 'web',
        dependencies: {
          '@my-org/ui': 'workspace:*',
          '@my-org/shared': 'workspace:*',
        },
      }),
      'apps/web/node_modules/@my-org/ui': ({ symlink }) =>
        symlink('../../../../packages/ui'),
      'apps/web/node_modules/@my-org/shared': ({ symlink }) =>
        symlink('../../../../packages/shared'),
    });

    const result = resolveWorkspaceCompilePackages({
      compilePackages: ['@my-org/ui', '@my-org/shared'],
      projectRoot: join(fixture.path, 'apps/web'),
    });

    expect(result).toEqual([
      {
        name: '@my-org/ui',
        dir: realpathSync(join(fixture.path, 'packages/ui')),
      },
      {
        name: '@my-org/shared',
        dir: realpathSync(join(fixture.path, 'packages/shared')),
      },
    ]);
  });

  it('resolves workspace packages hoisted to a parent node_modules directory', async () => {
    await using fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'node_modules/@my-org/ui': ({ symlink }) => symlink('../../packages/ui'),
      'apps/web/package.json': toJson({ name: 'web' }),
    });

    const result = resolveWorkspaceCompilePackages({
      compilePackages: ['@my-org/ui'],
      projectRoot: join(fixture.path, 'apps/web'),
    });

    expect(result).toEqual([
      {
        name: '@my-org/ui',
        dir: realpathSync(join(fixture.path, 'packages/ui')),
      },
    ]);
  });

  it('excludes published packages inside node_modules, including pnpm virtual store symlinks', async () => {
    await using fixture = await createFixture({
      'node_modules/.pnpm/published-pkg@1.0.0/node_modules/published-pkg/package.json':
        toJson({ name: 'published-pkg' }),
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/node_modules/published-pkg': ({ symlink }) =>
        symlink(
          '../../../node_modules/.pnpm/published-pkg@1.0.0/node_modules/published-pkg',
        ),
      'apps/web/node_modules/local-published/package.json': toJson({
        name: 'local-published',
        exports: { '.': './index.js' },
      }),
    });

    const result = resolveWorkspaceCompilePackages({
      compilePackages: ['published-pkg', 'local-published'],
      projectRoot: join(fixture.path, 'apps/web'),
    });

    expect(result).toEqual([]);
  });

  it('excludes sku, uninstalled packages, nested packages inside projectRoot, and duplicates', async () => {
    await using fixture = await createFixture({
      'packages/sku/package.json': toJson({ name: 'sku' }),
      'packages/ui/package.json': toJson({ name: '@my-org/ui' }),
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/local-subpkg/package.json': toJson({ name: 'local-subpkg' }),
      'apps/web/..dotdot-subpkg/package.json': toJson({
        name: 'dotdot-subpkg',
      }),
      'apps/web/node_modules/sku': ({ symlink }) =>
        symlink('../../../packages/sku'),
      'apps/web/node_modules/@my-org/ui': ({ symlink }) =>
        symlink('../../../../packages/ui'),
      'apps/web/node_modules/@my-org/ui-alias': ({ symlink }) =>
        symlink('../../../../packages/ui'),
      'apps/web/node_modules/local-subpkg': ({ symlink }) =>
        symlink('../local-subpkg'),
      'apps/web/node_modules/dotdot-subpkg': ({ symlink }) =>
        symlink('../..dotdot-subpkg'),
    });

    const result = resolveWorkspaceCompilePackages({
      compilePackages: [
        'sku',
        'not-installed',
        'local-subpkg',
        'dotdot-subpkg',
        '@my-org/ui',
        '@my-org/ui',
        '@my-org/ui-alias',
      ],
      projectRoot: join(fixture.path, 'apps/web'),
    });

    expect(result).toEqual([
      {
        name: '@my-org/ui',
        dir: realpathSync(join(fixture.path, 'packages/ui')),
      },
    ]);
  });
});
