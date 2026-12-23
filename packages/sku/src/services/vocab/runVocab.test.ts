import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import * as vocabCore from '@vocab/core';
import type { UserConfig } from '@vocab/core';
import { createFixture, type FsFixture } from 'fs-fixture';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SkuContext } from '../../context/createSkuContext.js';
import { compileVocab, validateVocab } from './runVocab.js';

vi.mock('@vocab/core', { spy: true });

const toJson = (value: Record<string, unknown>) =>
  `${JSON.stringify(value, null, 2)}\n`;

const createStubSkuContext = (compilePackages: string[]): SkuContext =>
  ({
    paths: {
      compilePackages: async () => compilePackages,
    },
  }) as unknown as SkuContext;

const createVocabConfig = (projectRoot: string): UserConfig => ({
  projectRoot,
  devLanguage: 'en',
  languages: [{ name: 'en' }, { name: 'th' }],
  ignore: ['node_modules/sku/**', 'node_modules/vocab/**'],
});

describe('compileVocab', () => {
  let fixture: FsFixture | undefined;
  let closeWatcher: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await closeWatcher?.();
    closeWatcher = undefined;
    await fixture?.rm();
    fixture = undefined;
  });

  it('compiles translations in both the app and workspace compilePackages without mutating node_modules', async () => {
    fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'packages/ui/src/Error.vocab/translations.json': toJson({
        heading: { message: 'Something went wrong' },
      }),
      'packages/ui/src/Error.vocab/th.translations.json': toJson({
        heading: { message: 'เกิดข้อผิดพลาด' },
      }),
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/src/App.vocab/translations.json': toJson({
        greeting: { message: 'Hello' },
      }),
      'apps/web/src/App.vocab/th.translations.json': toJson({
        greeting: { message: 'สวัสดี' },
      }),
      'apps/web/node_modules/@my-org/ui': ({ symlink }) =>
        symlink('../../../../packages/ui'),
      'apps/web/node_modules/published-pkg/package.json': toJson({
        name: 'published-pkg',
      }),
      'apps/web/node_modules/published-pkg/src/Banner.vocab/translations.json':
        toJson({
          title: { message: 'Published' },
        }),
    });

    const appRoot = join(fixture.path, 'apps/web');
    await compileVocab({
      watch: false,
      vocabConfig: createVocabConfig(appRoot),
      skuContext: createStubSkuContext(['@my-org/ui', 'published-pkg']),
    });

    const appCompiledPath = join(appRoot, 'src/App.vocab/index.ts');
    const pkgCompiledPath = join(
      fixture.path,
      'packages/ui/src/Error.vocab/index.ts',
    );
    const publishedCompiledPath = join(
      appRoot,
      'node_modules/published-pkg/src/Banner.vocab/index.ts',
    );

    expect(existsSync(appCompiledPath)).toBe(true);
    expect(existsSync(pkgCompiledPath)).toBe(true);
    expect(existsSync(publishedCompiledPath)).toBe(false);

    const pkgCompiled = await readFile(pkgCompiledPath, 'utf8');
    expect(pkgCompiled).toContain('Something went wrong');
    expect(pkgCompiled).toContain('เกิดข้อผิดพลาด');
  });

  it('returns a cleanup function that closes watchers in watch mode', async () => {
    fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'packages/ui/src/Error.vocab/translations.json': toJson({
        heading: { message: 'Something went wrong' },
      }),
      'packages/ui/src/Error.vocab/th.translations.json': toJson({
        heading: { message: 'เกิดข้อผิดพลาด' },
      }),
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/src/App.vocab/translations.json': toJson({
        greeting: { message: 'Hello' },
      }),
      'apps/web/src/App.vocab/th.translations.json': toJson({
        greeting: { message: 'สวัสดี' },
      }),
      'apps/web/node_modules/@my-org/ui': ({ symlink }) =>
        symlink('../../../../packages/ui'),
    });

    const appRoot = join(fixture.path, 'apps/web');
    closeWatcher = await compileVocab({
      watch: true,
      vocabConfig: createVocabConfig(appRoot),
      skuContext: createStubSkuContext(['@my-org/ui']),
    });

    expect(typeof closeWatcher).toBe('function');
    expect(existsSync(join(appRoot, 'src/App.vocab/index.ts'))).toBe(true);
    expect(
      existsSync(join(fixture.path, 'packages/ui/src/Error.vocab/index.ts')),
    ).toBe(true);
  });

  it('closes already-started watchers if compiling a workspace package fails in watch mode', async () => {
    fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/node_modules/@my-org/ui': ({ symlink }) =>
        symlink('../../../../packages/ui'),
    });

    const closeApp = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(vocabCore, 'compile')
      .mockResolvedValueOnce(closeApp)
      .mockRejectedValueOnce(new Error('Workspace compile failed'));

    const appRoot = join(fixture.path, 'apps/web');
    await expect(
      compileVocab({
        watch: true,
        vocabConfig: createVocabConfig(appRoot),
        skuContext: createStubSkuContext(['@my-org/ui']),
      }),
    ).rejects.toThrow('Workspace compile failed');

    expect(closeApp).toHaveBeenCalledTimes(1);
  });
});

describe('validateVocab', () => {
  it('returns true when app and workspace compilePackages translations are complete', async () => {
    await using fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'packages/ui/src/Error.vocab/translations.json': toJson({
        heading: { message: 'Something went wrong' },
      }),
      'packages/ui/src/Error.vocab/th.translations.json': toJson({
        heading: { message: 'เกิดข้อผิดพลาด' },
      }),
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/src/App.vocab/translations.json': toJson({
        greeting: { message: 'Hello' },
      }),
      'apps/web/src/App.vocab/th.translations.json': toJson({
        greeting: { message: 'สวัสดี' },
      }),
      'apps/web/node_modules/@my-org/ui': ({ symlink }) =>
        symlink('../../../../packages/ui'),
    });

    const appRoot = join(fixture.path, 'apps/web');
    const valid = await validateVocab({
      vocabConfig: createVocabConfig(appRoot),
      skuContext: createStubSkuContext(['@my-org/ui']),
    });

    expect(valid).toBe(true);
  });

  it('returns false when a key is missing in the app', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    await using fixture = await createFixture({
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/src/App.vocab/translations.json': toJson({
        greeting: { message: 'Hello' },
      }),
      'apps/web/src/App.vocab/th.translations.json': toJson({}),
    });

    const appRoot = join(fixture.path, 'apps/web');
    const valid = await validateVocab({
      vocabConfig: createVocabConfig(appRoot),
      skuContext: createStubSkuContext([]),
    });

    expect(valid).toBe(false);
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining('th'),
      '->',
      '"greeting"',
    );
  });

  it('returns false and reports a missing key in a symlinked workspace compilePackage once', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await using fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'packages/ui/src/Error.vocab/translations.json': toJson({
        heading: { message: 'Something went wrong' },
      }),
      'packages/ui/src/Error.vocab/th.translations.json': toJson({}),
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/src/App.vocab/translations.json': toJson({
        greeting: { message: 'Hello' },
      }),
      'apps/web/src/App.vocab/th.translations.json': toJson({
        greeting: { message: 'สวัสดี' },
      }),
      'apps/web/node_modules/@my-org/ui': ({ symlink }) =>
        symlink('../../../../packages/ui'),
    });

    const appRoot = join(fixture.path, 'apps/web');
    const valid = await validateVocab({
      vocabConfig: createVocabConfig(appRoot),
      skuContext: createStubSkuContext(['@my-org/ui']),
    });

    expect(valid).toBe(false);
    const missingKeyCalls = logSpy.mock.calls.filter((call) =>
      call.includes('"heading"'),
    );
    expect(missingKeyCalls).toHaveLength(1);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('@my-org/ui'),
    );
  });

  it('validates hoisted workspace compilePackages and ignores their own node_modules', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await using fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'packages/ui/src/Error.vocab/translations.json': toJson({
        heading: { message: 'Something went wrong' },
      }),
      'packages/ui/src/Error.vocab/th.translations.json': toJson({
        heading: { message: 'เกิดข้อผิดพลาด' },
      }),
      'packages/ui/node_modules/dev-only-pkg/src/Dev.vocab/translations.json':
        toJson({
          ignoredKey: { message: 'Dev only' },
        }),
      'node_modules/@my-org/ui': ({ symlink }) => symlink('../../packages/ui'),
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/src/App.vocab/translations.json': toJson({
        greeting: { message: 'Hello' },
      }),
      'apps/web/src/App.vocab/th.translations.json': toJson({
        greeting: { message: 'สวัสดี' },
      }),
    });

    const appRoot = join(fixture.path, 'apps/web');
    const valid = await validateVocab({
      vocabConfig: createVocabConfig(appRoot),
      skuContext: createStubSkuContext(['@my-org/ui']),
    });

    expect(valid).toBe(true);
    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('returns false when a hoisted workspace compilePackage is missing a key', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await using fixture = await createFixture({
      'packages/ui/package.json': toJson({
        name: '@my-org/ui',
        exports: { '.': './src/index.ts' },
      }),
      'packages/ui/src/Error.vocab/translations.json': toJson({
        heading: { message: 'Something went wrong' },
      }),
      'packages/ui/src/Error.vocab/th.translations.json': toJson({}),
      'node_modules/@my-org/ui': ({ symlink }) => symlink('../../packages/ui'),
      'apps/web/package.json': toJson({ name: 'web' }),
    });

    const appRoot = join(fixture.path, 'apps/web');
    const valid = await validateVocab({
      vocabConfig: createVocabConfig(appRoot),
      skuContext: createStubSkuContext(['@my-org/ui']),
    });

    expect(valid).toBe(false);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('@my-org/ui'),
    );
  });
});
