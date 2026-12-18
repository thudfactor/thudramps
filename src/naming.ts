import { colornames } from 'color-name-list/bestof';
import type { Oklab } from 'culori/fn';
import { deltaEOK, toOklab } from './color.ts';
import { InputError, type InputProblem } from './errors.ts';
import type { ColorInput, Ramp } from './types.ts';

export interface NamedColor {
  slug: string;
  hex: string;
}

export type AssignedName = Pick<Ramp, 'name' | 'nameSource'>;

export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

let cached: { list: NamedColor[]; labs: Oklab[] } | undefined;

function labOf(hex: string): Oklab {
  const lab = toOklab(hex);
  if (!lab) throw new Error(`unparseable color ${hex}`);
  return lab;
}

function index() {
  if (!cached) {
    const seen = new Set<string>();
    const list: NamedColor[] = [];
    for (const { name, hex } of colornames) {
      const slug = slugify(name);
      if (!/^[a-z]/.test(slug) || seen.has(slug)) continue;
      seen.add(slug);
      list.push({ slug, hex: hex.toLowerCase() });
    }
    cached = { list, labs: list.map(({ hex }) => labOf(hex)) };
  }
  return cached;
}

export function namedColors(): readonly NamedColor[] {
  return index().list;
}

export function nearestName(hex: string): string {
  const { list, labs } = index();
  const target = labOf(hex);
  let best = 0;
  let bestDistance = Infinity;
  labs.forEach((lab, i) => {
    const distance = deltaEOK(target, lab);
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return list[best]!.slug;
}

export function assignNames(inputs: readonly ColorInput[]): AssignedName[] {
  const taken = new Set<string>();
  const problems: InputProblem[] = [];
  for (const { hex, name } of inputs) {
    if (name === undefined) continue;
    if (taken.has(name)) {
      problems.push({ argument: `${hex}:${name}`, reason: `name "${name}" is used more than once` });
    }
    taken.add(name);
  }
  if (problems.length > 0) throw new InputError(problems);

  return inputs.map(({ hex, name }) => {
    if (name !== undefined) return { name, nameSource: 'user' };
    const base = nearestName(hex);
    let candidate = base;
    for (let n = 2; taken.has(candidate); n++) candidate = `${base}-${n}`;
    taken.add(candidate);
    return { name: candidate, nameSource: 'auto' };
  });
}
