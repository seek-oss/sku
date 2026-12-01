import { readFileSync } from 'node:fs';
import {
  parseSync,
  rawTransferSupported,
  type ParseResult,
  type ParserOptions,
} from 'oxc-parser';

// `oxc-parser` does not type its experimental options.
type RawTransferParserOptions = ParserOptions & {
  experimentalRawTransfer?: boolean;
};

const RAW_TRANSFER_BUFFER_BYTES = 6 * 1024 ** 3;

function meminfoBytes(meminfo: string, field: string): number | undefined {
  const kibibytes = new RegExp(`^${field}:\\s+(\\d+) kB$`, 'm').exec(
    meminfo,
  )?.[1];

  return kibibytes === undefined ? undefined : Number(kibibytes) * 1024;
}

/** Returns `true` if the Linux overcommit policy allows the raw transfer buffer, or if the policy is unknown. */
export function overcommitAllowsRawTransfer(
  overcommitMode: string,
  meminfo: string,
): boolean {
  switch (overcommitMode.trim()) {
    case '0': {
      const memTotal = meminfoBytes(meminfo, 'MemTotal');
      if (memTotal === undefined) {
        return true;
      }
      const swapTotal = meminfoBytes(meminfo, 'SwapTotal') ?? 0;
      return memTotal + swapTotal >= RAW_TRANSFER_BUFFER_BYTES;
    }

    case '2': {
      const commitLimit = meminfoBytes(meminfo, 'CommitLimit');
      const committed = meminfoBytes(meminfo, 'Committed_AS');
      if (commitLimit === undefined || committed === undefined) {
        return true;
      }
      return commitLimit - committed >= RAW_TRANSFER_BUFFER_BYTES;
    }

    default:
      return true;
  }
}

function readProcFile(path: string): string | undefined {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return undefined;
  }
}

function osAllowsRawTransfer(): boolean {
  if (process.platform !== 'linux') {
    return true;
  }

  const overcommitMode = readProcFile('/proc/sys/vm/overcommit_memory');
  const meminfo = readProcFile('/proc/meminfo');

  if (overcommitMode === undefined || meminfo === undefined) {
    return true;
  }

  return overcommitAllowsRawTransfer(overcommitMode, meminfo);
}

let rawTransferAvailable: boolean | undefined;

function isRawTransferAvailable(): boolean {
  rawTransferAvailable ??= rawTransferSupported() && osAllowsRawTransfer();

  return rawTransferAvailable;
}

// V8 throws this message. It's unlikely to change, but matching on it is brittle.
function isBufferAllocationError(error: unknown): boolean {
  return (
    error instanceof RangeError &&
    error.message === 'Array buffer allocation failed'
  );
}

/**
 * Parses with raw transfer unless `rawTransfer` is `false` or raw transfer cannot work.
 */
export function parse(
  filename: string,
  code: string,
  options: ParserOptions,
  rawTransfer: boolean | undefined,
): ParseResult {
  if (rawTransfer !== false && isRawTransferAvailable()) {
    const rawTransferOptions: RawTransferParserOptions = {
      ...options,
      experimentalRawTransfer: true,
    };

    try {
      return parseSync(filename, code, rawTransferOptions);
    } catch (error) {
      if (!isBufferAllocationError(error)) {
        throw error;
      }
      rawTransferAvailable = false;
    }
  }

  return parseSync(filename, code, options);
}
