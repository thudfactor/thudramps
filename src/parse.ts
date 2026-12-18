import { InputError, type InputProblem } from './errors.ts';
import type { ColorInput } from './types.ts';

type Checked<T> = T | { reason: string };

export const NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const NAME_RULE = 'name must be lowercase letters, digits and single hyphens, starting with a letter';

export function normalizeHex(raw: string): Checked<{ hex: string }> {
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

export function checkName(name: string): Checked<{ name: string }> {
  if (name === '') return { reason: 'name is empty' };
  if (!NAME_PATTERN.test(name)) return { reason: NAME_RULE };
  return { name };
}

export function parseColorArgs(args: readonly string[]): ColorInput[] {
  const inputs: ColorInput[] = [];
  const problems: InputProblem[] = [];
  for (const argument of args) {
    const separator = argument.indexOf(':');
    const hexPart = separator === -1 ? argument : argument.slice(0, separator);
    const hex = normalizeHex(hexPart);
    const name = separator === -1 ? undefined : checkName(argument.slice(separator + 1));

    if ('reason' in hex) problems.push({ argument, reason: hex.reason });
    if (name && 'reason' in name) problems.push({ argument, reason: name.reason });
    if ('hex' in hex && (!name || 'name' in name)) {
      inputs.push(name ? { hex: hex.hex, name: name.name } : { hex: hex.hex });
    }
  }
  if (problems.length > 0) throw new InputError(problems);
  return inputs;
}
