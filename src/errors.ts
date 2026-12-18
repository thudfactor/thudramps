export interface InputProblem {
  readonly argument: string;
  readonly reason: string;
}

export class InputError extends Error {
  readonly problems: readonly InputProblem[];

  constructor(problems: readonly InputProblem[]) {
    super(problems.map(({ argument, reason }) => `ramp: ${argument}: ${reason}`).join('\n'));
    this.name = 'InputError';
    this.problems = Object.freeze([...problems]);
  }
}
