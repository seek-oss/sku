import { compile, type UserConfig, validate } from '@vocab/core';
import { createDebug } from 'obug';

import { critical } from '@sku-private/utils/console';
import type { SkuContext } from '../../context/createSkuContext.js';
import { getVocabConfig } from './config.js';
import { resolveWorkspaceCompilePackages } from './resolveWorkspaceCompilePackages.js';

const log = createDebug('sku:vocab');

export const compileVocab = async ({
  watch,
  vocabConfig,
  skuContext,
}: {
  watch: boolean;
  vocabConfig: UserConfig;
  skuContext: SkuContext;
}) => {
  const projectRoot = vocabConfig.projectRoot ?? process.cwd();
  const workspacePackages = resolveWorkspaceCompilePackages({
    compilePackages: await skuContext.paths.compilePackages(),
    projectRoot,
  });

  const closers: Array<() => Promise<void>> = [];

  try {
    const closeApp = await compile({ watch }, vocabConfig);
    if (closeApp) {
      closers.push(closeApp);
    }

    for (const pkg of workspacePackages) {
      log(
        `Compiling Vocab translations for workspace package ${pkg.name} (${pkg.dir})`,
      );
      const closePkg = await compile(
        { watch },
        { ...vocabConfig, projectRoot: pkg.dir },
      );
      if (closePkg) {
        closers.push(closePkg);
      }
    }
  } catch (error) {
    await Promise.allSettled(closers.map((close) => close()));
    throw error;
  }

  if (watch) {
    return async () => {
      await Promise.all(closers.map((close) => close()));
    };
  }
};

export const validateVocab = async ({
  vocabConfig,
  skuContext,
}: {
  vocabConfig: UserConfig;
  skuContext: SkuContext;
}): Promise<boolean> => {
  const projectRoot = vocabConfig.projectRoot ?? process.cwd();
  const workspacePackages = resolveWorkspaceCompilePackages({
    compilePackages: await skuContext.paths.compilePackages(),
    projectRoot,
  });

  const appIgnore = [
    ...(vocabConfig.ignore ?? []),
    ...workspacePackages.map(({ name }) => `**/node_modules/${name}/**`),
  ];

  let valid = await validate({
    ...vocabConfig,
    ignore: appIgnore,
  });

  for (const pkg of workspacePackages) {
    log(
      `Validating Vocab translations for workspace package ${pkg.name} (${pkg.dir})`,
    );
    const pkgValid = await validate({
      ...vocabConfig,
      projectRoot: pkg.dir,
      ignore: [...(vocabConfig.ignore ?? []), '**/node_modules/**'],
    });

    if (!pkgValid) {
      console.error(
        critical(`Incomplete translations in workspace package "${pkg.name}"`),
      );
      valid = false;
    }
  }

  return valid;
};

export const runVocabCompile = async (skuContext: SkuContext) => {
  const vocabConfig = getVocabConfig(skuContext);
  if (vocabConfig) {
    console.log('Running Vocab compile');
    await compileVocab({ watch: false, vocabConfig, skuContext });
  }
};

export const watchVocabCompile = async (skuContext: SkuContext) => {
  const vocabConfig = getVocabConfig(skuContext);
  if (vocabConfig) {
    console.log('Starting Vocab compile in watch mode');
    return compileVocab({ watch: true, vocabConfig, skuContext });
  }
};
