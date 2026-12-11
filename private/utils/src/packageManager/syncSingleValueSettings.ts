import { singleValueSettings } from './pnpmWorkspaceDefaults.ts';
import {
  checkManagedScalar,
  checkMessage,
  createManagedNode,
  findDocPair,
  settingSubject,
  syncManagedScalar,
  type CheckContext,
  type SyncContext,
} from './syncShared.ts';

export const checkSingleValueSettings = (context: CheckContext): void => {
  for (const { key, value: defaultValue, comment } of singleValueSettings) {
    const pair = findDocPair(context.doc, key);

    if (!pair) {
      context.failures.push(
        checkMessage.missingWithDefault(settingSubject(key), defaultValue),
      );
      continue;
    }

    checkManagedScalar(context, {
      subject: settingSubject(key),
      pair,
      defaultValue,
      explanatory: comment,
    });
  }
};

export const syncSingleValueSettings = (context: SyncContext): void => {
  const { doc, recordMutation } = context;

  for (const { key, value: defaultValue, comment } of singleValueSettings) {
    const pair = findDocPair(doc, key);

    if (!pair) {
      doc.set(key, createManagedNode(doc, defaultValue, comment));
      recordMutation(`added ${key}: ${defaultValue}`);
      continue;
    }

    syncManagedScalar(context, {
      path: key,
      pair,
      defaultValue,
      explanatory: comment,
    });
  }
};
