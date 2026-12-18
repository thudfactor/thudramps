import { InputError, type InputProblem } from './errors.ts';
import type { ColorInput } from './types.ts';

type HexResult = { hex: string } | { reason: string };

export function normalizeHex(raw: string): HexResult {
  const digits = raw.startsWith('#') ? raw.slice(1) : raw;
  if (!/^[0-9a-f]+$/i.test(digits)) return { reason: 'not a hex color' };
  switch (digits.length) {
    case 3:
      return { hex: `#${[...digits].map((d) => d + d).join('')}`.toLowerCase() };
    case 6:
      return { hex: `#${digits}`.toLowerCase() };
    case 4:
    case 8:
      return { reason: 'alpha is not supported' };
    default:
      return { reason: 'expected 3 or 6 hex digits' };
  }
}

export function parseColorArgs(args: readonly string[]): ColorInput[] {
  const inputs: ColorInput[] = [];
  const problems: InputProblem[] = [];
  for (const argument of args) {
    const result = normalizeHex(argument);
    if ('hex' in result) inputs.push({ hex: result.hex });
    else problems.push({ argument, reason: result.reason });
  }
  if (problems.length > 0) throw new InputError(problems);
  return inputs;
}
