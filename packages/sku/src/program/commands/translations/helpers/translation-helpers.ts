import { resolveConfig } from '@vocab/core';

import type { SkuContext } from '../../../../context/createSkuContext.js';
import { getVocabConfig } from '../../../../services/vocab/config.js';

export const getResolvedVocabConfig = async ({
  translationSubCommand,
  skuContext,
}: {
  translationSubCommand: 'compile' | 'validate';
  skuContext: SkuContext;
}) => {
  const vocabConfigFromSkuConfig = getVocabConfig(skuContext);
  const resolvedVocabConfig = await resolveConfig();

  if (vocabConfigFromSkuConfig && resolvedVocabConfig) {
    console.log(
      `Ignoring vocab config file in ${resolvedVocabConfig.projectRoot}. Sku only supports multi-language applications by configuring the "languages" property in your sku config.`,
    );
  }

  if (!vocabConfigFromSkuConfig) {
    let errorMessage =
      'No "languages" configured. Please configure "languages" in your sku config before running translation commands.';

    if (resolvedVocabConfig) {
      errorMessage += `\nIt looks like you have a vocab config file in ${resolvedVocabConfig.projectRoot}. Perhaps you intended to run "vocab ${translationSubCommand}" instead?`;
    }

    throw new Error(errorMessage);
  }

  return vocabConfigFromSkuConfig;
};
