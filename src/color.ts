import { clampRgb, converter, differenceEuclidean, formatHex, inGamut, modeHsl, modeOklab, modeOklch, modeP3, modeRgb, useMode } from 'culori/fn';

useMode(modeRgb);
useMode(modeP3);
useMode(modeHsl);
useMode(modeOklab);
useMode(modeOklch);

export const toOklch = converter('oklch');
export const toHsl = converter('hsl');
export const toOklab = converter('oklab');
export const isInGamut = { p3: inGamut('p3'), rgb: inGamut('rgb') } as const;
export type Gamut = keyof typeof isInGamut;
export const deltaEOK = differenceEuclidean('oklab');
export { formatHex };
export const clipToSrgb = clampRgb;
