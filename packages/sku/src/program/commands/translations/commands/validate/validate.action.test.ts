import { join } from 'node:path';
import { createFixture } from 'fs-fixture';
import { describe, expect, it, vi } from 'vitest';

import type { SkuContext } from '../../../../../context/createSkuContext.js';
import * as configureModule from '../../../../../utils/configure.js';
import * as helpersModule from '../../helpers/translation-helpers.js';

const toJson = (value: Record<string, unknown>) =>
  `${JSON.stringify(value, null, 2)}\n`;

const createStubSkuContext = (): SkuContext =>
  ({
    languages: [{ name: 'en' }, { name: 'th' }],
  }) as unknown as SkuContext;

describe('validateAction', () => {
  it('exits with code 1 when translations are missing a key', async () => {
    const { validateAction } = await import('./validate.action.js');
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const exitSpy = vi
      .spyOn(process, 'exit')
      .mockImplementation(() => undefined as never);
    vi.spyOn(configureModule, 'configureProject').mockResolvedValue();

    await using fixture = await createFixture({
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/src/App.vocab/translations.json': toJson({
        greeting: { message: 'Hello' },
      }),
      'apps/web/src/App.vocab/th.translations.json': toJson({}),
    });

    const appRoot = join(fixture.path, 'apps/web');
    vi.spyOn(helpersModule, 'getResolvedVocabConfig').mockResolvedValue({
      projectRoot: appRoot,
      devLanguage: 'en',
      languages: [{ name: 'en' }, { name: 'th' }],
      generatedLanguages: [],
      ignore: ['node_modules/sku/**', 'node_modules/vocab/**'],
    });

    await validateAction({ skuContext: createStubSkuContext() });

    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('Translation validation failed'),
    );
    expect(logSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('Successfully validated translations'),
    );
  });

  it('succeeds without calling process.exit when all translations are valid', async () => {
    const { validateAction } = await import('./validate.action.js');
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const exitSpy = vi
      .spyOn(process, 'exit')
      .mockImplementation(() => undefined as never);
    vi.spyOn(configureModule, 'configureProject').mockResolvedValue();

    await using fixture = await createFixture({
      'apps/web/package.json': toJson({ name: 'web' }),
      'apps/web/src/App.vocab/translations.json': toJson({
        greeting: { message: 'Hello' },
      }),
      'apps/web/src/App.vocab/th.translations.json': toJson({
        greeting: { message: 'สวัสดี' },
      }),
    });

    const appRoot = join(fixture.path, 'apps/web');
    vi.spyOn(helpersModule, 'getResolvedVocabConfig').mockResolvedValue({
      projectRoot: appRoot,
      devLanguage: 'en',
      languages: [{ name: 'en' }, { name: 'th' }],
      generatedLanguages: [],
      ignore: ['node_modules/sku/**', 'node_modules/vocab/**'],
    });

    await validateAction({ skuContext: createStubSkuContext() });

    expect(exitSpy).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining('Successfully validated translations'),
    );
  });
});
