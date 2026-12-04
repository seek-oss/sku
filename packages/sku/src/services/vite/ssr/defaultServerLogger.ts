import type { SkuServerLogger } from './types.js';

/**
 * Default SSR server runtime logger used when the server entry omits `logger`.
 * Calls `console.*` dynamically so runtime spies/mocks continue to intercept it.
 */
export const defaultServerLogger: SkuServerLogger = {
  info(_fields, message) {
    console.info(message);
  },
  error(fields, message) {
    if ('error' in fields && fields.error !== undefined) {
      console.error(fields.error);
      return;
    }
    console.error(message);
  },
};
