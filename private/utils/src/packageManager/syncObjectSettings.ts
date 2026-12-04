import { isMap, isScalar, type YAMLMap } from 'yaml';
import { objectSettings } from './pnpmWorkspaceDefaults.ts';
import {
  checkManagedScalar,
  checkMessage,
  createManagedNode,
  ensureMap,
  entrySubject,
  findPair,
  getNodeKey,
  isManaged,
  nodeKind,
  settingSubject,
  syncManagedScalar,
  type CheckContext,
  type SyncContext,
} from './syncShared.ts';

type ObjectEntries = Readonly<Record<string, boolean>>;

export const checkObjectSettings = (context: CheckContext): void => {
  const { doc, failures } = context;

  for (const { key, entries } of objectSettings) {
    if (!doc.has(key)) {
      failures.push(checkMessage.missing(settingSubject(key)));
      continue;
    }

    const mapNode = doc.get(key, true);
    if (!isMap(mapNode)) {
      failures.push(
        checkMessage.kindMismatch(
          settingSubject(key),
          'a map',
          nodeKind(mapNode),
        ),
      );
      continue;
    }

    for (const [subKey, defaultValue] of Object.entries(entries)) {
      const pair = findPair(mapNode, subKey);
      const subject = settingSubject(`${key}.${subKey}`);

      if (!pair) {
        failures.push(checkMessage.missingWithDefault(subject, defaultValue));
        continue;
      }

      if (isScalar(pair.value)) {
        checkManagedScalar(context, { subject, pair, defaultValue });
      }
    }

    for (const pair of mapNode.items) {
      const subKey = getNodeKey(pair.key);
      if (!(subKey in entries) && isManaged(pair.value)) {
        failures.push(checkMessage.retiredMarker(entrySubject(subKey, key)));
      }
    }
  }
};

const syncObjectPair = (
  mapNode: YAMLMap,
  key: string,
  subKey: string,
  defaultValue: boolean,
  context: SyncContext,
): void => {
  const pair = findPair(mapNode, subKey);

  if (!pair) {
    mapNode.set(subKey, createManagedNode(context.doc, defaultValue));
    context.recordMutation(`added ${key}.${subKey}: ${defaultValue}`);
    return;
  }

  if (isScalar(pair.value)) {
    syncManagedScalar(context, {
      path: `${key}.${subKey}`,
      pair,
      defaultValue,
    });
  }
};

const removeRetiredObjectKeys = (
  mapNode: YAMLMap,
  key: string,
  entries: ObjectEntries,
  context: SyncContext,
): void => {
  mapNode.items = mapNode.items.filter((pair) => {
    const subKey = getNodeKey(pair.key);
    if (subKey in entries || !isManaged(pair.value)) {
      return true;
    }

    context.recordMutation(`removed retired entry ${key}.${subKey}`);
    return false;
  });
};

export const syncObjectSettings = (context: SyncContext): void => {
  for (const { key, entries } of objectSettings) {
    const mapNode = ensureMap(context, key);
    if (!mapNode) {
      continue;
    }

    for (const [subKey, defaultValue] of Object.entries(entries)) {
      syncObjectPair(mapNode, key, subKey, defaultValue, context);
    }

    removeRetiredObjectKeys(mapNode, key, entries, context);
  }
};
