export const STEP_LABELS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

export type StepLabel = (typeof STEP_LABELS)[number];

export const LIGHTNESS: Readonly<Record<StepLabel, number>> = {
  50: 0.97,
  100: 0.93,
  200: 0.87,
  300: 0.79,
  400: 0.7,
  500: 0.62,
  600: 0.54,
  700: 0.46,
  800: 0.38,
  900: 0.3,
  950: 0.23,
};

export const CHROMA_TAPER: Readonly<Record<StepLabel, number>> = {
  50: 0.15,
  100: 0.3,
  200: 0.55,
  300: 0.8,
  400: 0.95,
  500: 1,
  600: 1,
  700: 0.9,
  800: 0.75,
  900: 0.6,
  950: 0.45,
};
