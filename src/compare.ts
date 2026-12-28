import { format, parse, resolve } from 'node:path';
import { InputError } from './errors.ts';

export type CompareRequest = { mode: 'off' } | { mode: 'derive' } | { mode: 'explicit'; path: string };

const FLAG = '--compare';

const compareError = (reason: string) => new InputError([{ argument: FLAG, reason }]);

export function extractCompare(args: readonly string[]): { request: CompareRequest; rest: string[] } {
  let request: CompareRequest = { mode: 'off' };
  const rest: string[] = [];
  let optionsEnded = false;

  for (const arg of args) {
    if (optionsEnded || (arg !== FLAG && !arg.startsWith(`${FLAG}=`))) {
      if (arg === '--') optionsEnded = true;
      rest.push(arg);
      continue;
    }
    if (request.mode !== 'off') throw compareError('given more than once');
    if (arg === FLAG) {
      request = { mode: 'derive' };
    } else {
      const path = arg.slice(FLAG.length + 1);
      if (path === '') throw compareError('path is empty');
      request = { mode: 'explicit', path };
    }
  }
  return { request, rest };
}

export function deriveComparePath(filename: string, mainIsCss = true): string {
  const { dir, name, ext } = parse(filename);
  return format({ dir, name: `${name}.compare`, ext: (mainIsCss && ext) || '.css' });
}

export function resolveComparePath(
  request: CompareRequest,
  filename: string | undefined,
  mainIsCss = true,
): string | undefined {
  if (request.mode === 'off') return undefined;
  if (request.mode === 'derive' && filename === undefined) {
    throw compareError('needs --filename to derive a name, or use --compare=<path>');
  }
  const path = request.mode === 'derive' ? deriveComparePath(filename!, mainIsCss) : request.path;
  if (filename !== undefined && resolve(path) === resolve(filename)) {
    throw compareError(`same path as --filename (${path})`);
  }
  return path;
}
