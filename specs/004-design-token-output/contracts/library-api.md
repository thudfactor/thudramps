# Contract: Library API changes (0.4.0)

This extends [003 library-api.md](../../003-spot-fallbacks/contracts/library-api.md) and only adds.

```ts
/** Render the design token file described in tokens-output.md. Pure and deterministic. */
export function renderTokens(ramps: readonly Ramp[]): string;
```

It returns text, like `renderCss` and `renderComparisonCss`. A caller who wants the object can use
`JSON.parse`.
