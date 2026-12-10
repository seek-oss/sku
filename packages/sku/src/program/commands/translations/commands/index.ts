import { compileCommand } from './compile/compile.command.js';
import { validateCommand } from './validate/validate.command.js';
/* [add-sku-command-generator: import] */

export const commands = [
  compileCommand,
  validateCommand,
  /* [add-sku-command-generator: invocation] */
];
