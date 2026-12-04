import { isMap, isSeq, type Document, type YAMLMap, type YAMLSeq } from 'yaml';
import { pnpmWorkspaceSettings } from './pnpmWorkspaceDefaults.ts';
import {
  checkMessage,
  entrySubject,
  getNodeKey,
  isManaged,
  settingSubject,
  type CheckContext,
  type RecordMutation,
  type SyncContext,
} from './syncShared.ts';

/**
 * Top-level pairs whose key is not one of sku's current settings. Any marked
 * value left in them, whether a single value or a list or map entry, is retired.
 */
const pairsOutsideDefaults = (doc: Document) =>
  isMap(doc.contents)
    ? doc.contents.items.filter(
        (pair) => !(getNodeKey(pair.key) in pnpmWorkspaceSettings),
      )
    : [];

const isCollection = (node: unknown): node is YAMLSeq | YAMLMap =>
  isSeq(node) || isMap(node);

const markedEntryNames = (collection: YAMLSeq | YAMLMap): string[] =>
  isSeq(collection)
    ? collection.items.filter(isManaged).map(getNodeKey)
    : collection.items
        .filter((pair) => isManaged(pair.value))
        .map((pair) => getNodeKey(pair.key));

export const checkRetiredSettings = ({ doc, failures }: CheckContext): void => {
  for (const pair of pairsOutsideDefaults(doc)) {
    const key = getNodeKey(pair.key);

    if (isManaged(pair.value)) {
      failures.push(checkMessage.retiredMarker(settingSubject(key)));
    } else if (isCollection(pair.value)) {
      for (const name of markedEntryNames(pair.value)) {
        failures.push(checkMessage.retiredMarker(entrySubject(name, key)));
      }
    }
  }
};

/** Removes marked entries from a collection. Returns whether any were removed. */
const removeMarkedEntries = (
  collection: YAMLSeq | YAMLMap,
  key: string,
  recordMutation: RecordMutation,
): boolean => {
  const initialLength = collection.items.length;

  if (isSeq(collection)) {
    collection.items = collection.items.filter((item) => {
      if (!isManaged(item)) {
        return true;
      }
      recordMutation(`removed retired entry ${getNodeKey(item)} from ${key}`);
      return false;
    });
  } else {
    collection.items = collection.items.filter((pair) => {
      if (!isManaged(pair.value)) {
        return true;
      }
      recordMutation(`removed retired entry ${key}.${getNodeKey(pair.key)}`);
      return false;
    });
  }

  return collection.items.length < initialLength;
};

export const syncRetiredSettings = ({
  doc,
  recordMutation,
}: SyncContext): void => {
  for (const pair of pairsOutsideDefaults(doc)) {
    const key = getNodeKey(pair.key);

    if (isManaged(pair.value)) {
      doc.delete(key);
      recordMutation(`removed retired entry ${key}`);
      continue;
    }

    if (!isCollection(pair.value)) {
      continue;
    }

    // Only a setting sku emptied is removed; an empty one the user wrote stays.
    const removedAny = removeMarkedEntries(pair.value, key, recordMutation);
    if (removedAny && pair.value.items.length === 0) {
      doc.delete(key);
      recordMutation(`removed retired setting ${key}`);
    }
  }
};
