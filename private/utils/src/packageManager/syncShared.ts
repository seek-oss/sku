import {
  isMap,
  isScalar,
  isSeq,
  type Document,
  type Pair,
  type Scalar,
  type YAMLMap,
  type YAMLSeq,
} from 'yaml';
import { MANAGED_BY_SKU_MARKER } from './pnpmWorkspaceDefaults.ts';

export const pnpmWorkspaceFileName = 'pnpm-workspace.yaml';

export type RecordMutation = (message: string) => void;

export interface CheckContext {
  doc: Document;
  failures: string[];
  advisories: string[];
}

export interface SyncContext {
  doc: Document;
  recordMutation: RecordMutation;
}

/** The plain value of a scalar node, or the node itself for collections. */
const scalarValue = (node: unknown): unknown =>
  isScalar(node) ? node.value : node;

export const getNodeKey = (node: unknown): string => String(scalarValue(node));

/** Whether sku owns a node's value, as declared by its managed marker comment. */
export const isManaged = (node: unknown): boolean =>
  isScalar(node) && Boolean(node.comment?.includes(MANAGED_BY_SKU_MARKER));

/** Narrows a node to a scalar holding a plain string value. */
export const isStringScalar = (
  node: unknown,
): node is Scalar & { value: string } =>
  isScalar(node) && typeof node.value === 'string';

export const findPair = (map: YAMLMap, key: string) =>
  map.items.find((pair) => getNodeKey(pair.key) === key);

export const findDocPair = (doc: Document, key: string) =>
  isMap(doc.contents) ? findPair(doc.contents, key) : undefined;

const managedComment = (explanatory?: string) =>
  explanatory
    ? ` ${explanatory} ${MANAGED_BY_SKU_MARKER}`
    : ` ${MANAGED_BY_SKU_MARKER}`;

/** Whether a scalar carries exactly the comments sku writes, and nothing else. */
export const hasManagedComment = (
  node: unknown,
  explanatory?: string,
): boolean =>
  isScalar(node) &&
  node.comment === managedComment(explanatory) &&
  !node.commentBefore;

const hasCommentBefore = (node: unknown): boolean =>
  isScalar(node) && Boolean(node.commentBefore);

/** Whether a pair's comments are already in the form adoption would write. */
const isAdopted = (pair: Pair, explanatory?: string): boolean =>
  hasManagedComment(pair.value, explanatory) && !hasCommentBefore(pair.key);

const clearCommentBefore = (node: unknown): void => {
  if (isScalar(node)) {
    node.commentBefore = undefined;
  }
};

/** Writes sku's comment onto a scalar. Returns whether anything changed. */
export const setManagedComment = (
  node: unknown,
  explanatory?: string,
): boolean => {
  if (!isScalar(node)) {
    return false;
  }

  const modified = !hasManagedComment(node, explanatory);
  node.comment = managedComment(explanatory);
  node.commentBefore = undefined;
  return modified;
};

/** Creates a node carrying sku's managed marker comment. */
export const createManagedNode = (
  doc: Document,
  value: unknown,
  explanatory?: string,
) => {
  const node = doc.createNode(value);
  setManagedComment(node, explanatory);
  return node;
};

const ensureNode = (context: SyncContext, key: string, empty: unknown) => {
  const { doc } = context;

  if (!doc.has(key)) {
    doc.set(key, doc.createNode(empty));
    context.recordMutation(`added ${key}`);
  }

  return doc.get(key, true);
};

/** Ensures a top-level key holds a sequence, adding an empty one if missing. */
export const ensureSeq = (
  context: SyncContext,
  key: string,
): YAMLSeq | undefined => {
  const node = ensureNode(context, key, []);

  if (isSeq(node)) {
    return node;
  }

  if (isStringScalar(node)) {
    // pnpm's matcher wraps a scalar in a one-entry list, so this keeps the
    // value's meaning while giving check and sync a list to work with.
    const seq = context.doc.createNode([]) as YAMLSeq;
    seq.items.push(node);
    context.doc.set(key, seq);
    context.recordMutation(`normalised ${key}`);
    return seq;
  }

  return undefined;
};

/** Ensures a top-level key holds a map, adding an empty one if missing. */
export const ensureMap = (
  context: SyncContext,
  key: string,
): YAMLMap | undefined => {
  const node = ensureNode(context, key, {});
  return isMap(node) ? node : undefined;
};

/** Describes a node's YAML kind for check messages, e.g. `"a list"`. */
export const nodeKind = (node: unknown): string => {
  if (isSeq(node)) {
    return 'a list';
  }
  if (isMap(node)) {
    return 'a map';
  }
  return node == null ? 'empty' : 'a single value';
};

const prefixed = (message: string) => `${pnpmWorkspaceFileName}: ${message}`;

/** Names a setting in a check message, e.g. `"allowBuilds.@swc/core"`. */
export const settingSubject = (path: string) => `"${path}"`;

/** Names an array entry in a check message, e.g. `"eslint" in publicHoistPattern`. */
export const entrySubject = (value: string, key: string) =>
  `"${value}" in ${key}`;

export const checkMessage = {
  missing: (subject: string) => prefixed(`${subject} is missing.`),
  missingWithDefault: (subject: string, recommended: unknown) =>
    prefixed(`${subject} is missing, recommended is ${recommended}.`),
  valueMismatch: (subject: string, current: unknown, recommended: unknown) =>
    prefixed(
      `${subject} has value ${String(current)}, recommended is ${recommended}.`,
    ),
  kindMismatch: (subject: string, expected: string, actual: string) =>
    prefixed(`${subject} should be ${expected}, but is ${actual}.`),
  missingMarker: (subject: string) =>
    prefixed(
      `${subject} matches sku's default but is missing the "${MANAGED_BY_SKU_MARKER}" marker.`,
    ),
  commentMismatch: (subject: string, explanatory?: string) =>
    prefixed(
      `${subject} should only carry the comment "#${managedComment(explanatory)}".`,
    ),
  retiredMarker: (subject: string) =>
    prefixed(
      `${subject} is marked with "${MANAGED_BY_SKU_MARKER}", but is no longer a sku default.`,
    ),
  duplicate: (subject: string) => prefixed(`duplicate ${subject}.`),
};

interface ManagedScalar {
  pair: Pair;
  defaultValue: unknown;
  explanatory?: string;
}

/**
 * Compares a scalar against sku's default. The managed marker decides whether
 * drift is sku's to correct (a failure) or the user's own choice (an advisory).
 */
export const checkManagedScalar = (
  context: CheckContext,
  {
    subject,
    pair,
    defaultValue,
    explanatory,
  }: ManagedScalar & { subject: string },
): void => {
  const currentValue = scalarValue(pair.value);

  if (currentValue === defaultValue) {
    if (!isManaged(pair.value)) {
      context.failures.push(checkMessage.missingMarker(subject));
    } else if (!isAdopted(pair, explanatory)) {
      context.failures.push(checkMessage.commentMismatch(subject, explanatory));
    }
    return;
  }

  const mismatch = checkMessage.valueMismatch(
    subject,
    currentValue,
    defaultValue,
  );
  if (isManaged(pair.value)) {
    context.failures.push(mismatch);
  } else {
    context.advisories.push(mismatch);
  }
};

/**
 * Adopts a scalar that matches sku's default, or rewrites a marked one that
 * has drifted. Unmarked values that differ are the user's and left alone.
 */
export const syncManagedScalar = (
  context: SyncContext,
  { path, pair, defaultValue, explanatory }: ManagedScalar & { path: string },
): void => {
  const currentValue = scalarValue(pair.value);

  if (currentValue === defaultValue) {
    if (!isAdopted(pair, explanatory)) {
      setManagedComment(pair.value, explanatory);
      clearCommentBefore(pair.key);
      context.recordMutation(`adopted ${path}: ${String(currentValue)}`);
    }
    return;
  }

  if (!isManaged(pair.value)) {
    return;
  }

  pair.value = createManagedNode(context.doc, defaultValue, explanatory);
  clearCommentBefore(pair.key);
  context.recordMutation(
    `updated ${path}: ${String(currentValue)} → ${String(defaultValue)}`,
  );
};
