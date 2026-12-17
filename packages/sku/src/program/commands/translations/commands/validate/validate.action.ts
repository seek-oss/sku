import { validateVocab } from '../../../../../services/vocab/runVocab.js';
import { getResolvedVocabConfig } from '../../helpers/translation-helpers.js';
import { configureProject } from '../../../../../utils/configure.js';
import type { SkuContext } from '../../../../../context/createSkuContext.js';
import { accentLight, critical, strong } from '@sku-private/utils/console';

const log = (message: string) => console.log(accentLight(message));

export const validateAction = async ({
  skuContext,
}: {
  skuContext: SkuContext;
}) => {
  await configureProject(skuContext);
  try {
    const vocabConfigFromSkuConfig = await getResolvedVocabConfig({
      translationSubCommand: 'validate',
      skuContext,
    });

    log('Validating translations...');
    const valid = await validateVocab({
      vocabConfig: vocabConfigFromSkuConfig,
      skuContext,
    });

    if (!valid) {
      console.error(critical('Translation validation failed'));
      process.exit(1);
      return;
    }

    log('Successfully validated translations');
  } catch (e) {
    if (e) {
      console.error(`Error running ${strong(`translations validate`)}:`, e);
    }
    process.exit(1);
  }
};
