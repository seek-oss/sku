import { beforeEach, describe, expect, it, vi } from 'vitest';
import { overcommitAllowsRawTransfer } from './index.ts';

const { parseSync } = vi.hoisted(() => ({ parseSync: vi.fn() }));

vi.mock('oxc-parser', () => ({ parseSync, rawTransferSupported: () => true }));

// The OS check then allows raw transfer on every platform, so the tests control the allocation.
vi.mock('node:fs', () => ({
  readFileSync: () => {
    throw new Error('ENOENT');
  },
}));

const GIB_IN_KB = 1024 ** 2;

function meminfo(fieldsInGib: Record<string, number>): string {
  return Object.entries(fieldsInGib)
    .map(([field, gib]) => `${field}:${' '.repeat(8)}${gib * GIB_IN_KB} kB`)
    .join('\n');
}

const overcommitCases: Array<{
  name: string;
  mode: string;
  fieldsInGib: Record<string, number>;
  expected: boolean;
}> = [
  {
    name: 'heuristic, 4 GiB RAM, no swap',
    mode: '0',
    fieldsInGib: { MemTotal: 4, SwapTotal: 0 },
    expected: false,
  },
  {
    name: 'heuristic, 4 GiB RAM, 2 GiB swap',
    mode: '0',
    fieldsInGib: { MemTotal: 4, SwapTotal: 2 },
    expected: true,
  },
  {
    name: 'heuristic, 16 GiB RAM',
    mode: '0',
    fieldsInGib: { MemTotal: 16, SwapTotal: 0 },
    expected: true,
  },
  {
    name: 'heuristic, no MemTotal',
    mode: '0',
    fieldsInGib: {},
    expected: true,
  },
  {
    name: 'always overcommit, 4 GiB RAM',
    mode: '1',
    fieldsInGib: { MemTotal: 4, SwapTotal: 0 },
    expected: true,
  },
  {
    name: 'strict, 4 GiB of commit left',
    mode: '2',
    fieldsInGib: { CommitLimit: 12, Committed_AS: 8 },
    expected: false,
  },
  {
    name: 'strict, 8 GiB of commit left',
    mode: '2',
    fieldsInGib: { CommitLimit: 12, Committed_AS: 4 },
    expected: true,
  },
  {
    name: 'strict, no CommitLimit',
    mode: '2',
    fieldsInGib: { Committed_AS: 4 },
    expected: true,
  },
  {
    name: 'unknown mode',
    mode: '3',
    fieldsInGib: { MemTotal: 4 },
    expected: true,
  },
];

describe('overcommitAllowsRawTransfer', () => {
  it.each(overcommitCases)(
    '$name → $expected',
    ({ mode, fieldsInGib, expected }) => {
      expect(
        overcommitAllowsRawTransfer(`${mode}\n`, meminfo(fieldsInGib)),
      ).toBe(expected);
    },
  );
});

describe('parse', () => {
  beforeEach(() => {
    vi.resetModules();
    parseSync.mockReset();
  });

  // `parse` caches whether raw transfer is available, so each test imports a fresh module.
  async function importParse() {
    return (await import('./index.ts')).parse;
  }

  it('uses raw transfer by default', async () => {
    const parse = await importParse();
    parseSync.mockReturnValue('ast');

    expect(parse('a.js', 'x', { lang: 'js' }, undefined)).toBe('ast');
    expect(parseSync).toHaveBeenCalledWith('a.js', 'x', {
      lang: 'js',
      experimentalRawTransfer: true,
    });
  });

  it('does not use raw transfer if the option is false', async () => {
    const parse = await importParse();
    parseSync.mockReturnValue('ast');

    parse('a.js', 'x', { lang: 'js' }, false);
    expect(parseSync).toHaveBeenCalledExactlyOnceWith('a.js', 'x', {
      lang: 'js',
    });
  });

  it('falls back when the buffer cannot be allocated, and does not try raw transfer again', async () => {
    const parse = await importParse();
    parseSync.mockImplementation((_filename, _code, options) => {
      if (options.experimentalRawTransfer) {
        throw new RangeError('Array buffer allocation failed');
      }
      return 'ast';
    });

    expect(parse('a.js', 'x', {}, undefined)).toBe('ast');
    expect(parse('b.js', 'y', {}, undefined)).toBe('ast');
    expect(
      parseSync.mock.calls.map(([filename, , options]) => [filename, options]),
    ).toEqual([
      ['a.js', { experimentalRawTransfer: true }],
      ['a.js', {}],
      ['b.js', {}],
    ]);
  });

  it('rethrows other errors', async () => {
    const parse = await importParse();
    const error = new RangeError('Maximum call stack size exceeded');
    parseSync.mockImplementation(() => {
      throw error;
    });

    expect(() => parse('a.js', 'x', {}, undefined)).toThrow(error);
  });
});
