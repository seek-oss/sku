import { join } from 'node:path';
import { createFixture } from 'fs-fixture';
import { describe, expect, it, vi } from 'vitest';

import type { SkuContext } from '../../../../../context/createSkuContext.js';
import * as configureModule from '../../../../../utils/configure.js';
import * as helpersModule from '../../helpers/translation-helpers.js';

const toJson = (value: Record<string, unknown>) =>
  `${JSON.stringify(value, null, 2)}\n`;

const createStubSkuContext = (compilePackages: string[] = []): SkuContext =>
  ({
    languages: [{ name: 'en' }, { name: 'th' }],
    paths: {
      compilePackages: async () => compilePackages,
    },
  }) as unknown as SkuContext;

describe('validateAction', () => {
  it('validates translations in workspace compilePackages and reports missing keys', async () => {
    const { validateAction } = await import('./validate.action.js');
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(configureModule, 'configureProject').mockResolvedValue();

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
      'apps/web/node_modules/@my-org/ui': ({ symlink }) =>
        symlink('../../../../packages/ui'),
    });

    const appRoot = join(fixture.path, 'apps/web');
    vi.spyOn(helpersModule, 'getResolvedVocabConfig').mockResolvedValue({
      projectRoot: appRoot,
      devLanguage: 'en',
      languages: [{ name: 'en' }, { name: 'th' }],
      generatedLanguages: [],
      ignore: ['node_modules/sku/**', 'node_modules/vocab/**'],
    });

    await validateAction({ skuContext: createStubSkuContext(['@my-org/ui']) });

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining('th'),
      '->',
      '"heading"',
    );
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('@my-org/ui'),
    );
  });

  it('validates complete translations in both the app and workspace compilePackages without errors', async () => {
    const { validateAction } = await import('./validate.action.js');
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(configureModule, 'configureProject').mockResolvedValue();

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
    vi.spyOn(helpersModule, 'getResolvedVocabConfig').mockResolvedValue({
      projectRoot: appRoot,
      devLanguage: 'en',
      languages: [{ name: 'en' }, { name: 'th' }],
      generatedLanguages: [],
      ignore: ['node_modules/sku/**', 'node_modules/vocab/**'],
    });

    await validateAction({ skuContext: createStubSkuContext(['@my-org/ui']) });

    expect(errorSpy).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining('Successfully validated translations'),
    );
  });
});
