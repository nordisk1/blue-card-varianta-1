export const APPRECIATION_RULES = {
  yellowEvery: 1000,
  yellowMax: 3,
  redFrom: 3000,
  redEvery: 2500,
  redMax: 2,
  blueAt: 10500,
} as const;

export interface AppreciationTiers {
  yellow: number;
  red: number;
  blue: boolean;
}

export function getAppreciationTiers(total: number): AppreciationTiers {
  const safeTotal = Math.max(0, total);
  const yellow = Math.min(
    APPRECIATION_RULES.yellowMax,
    Math.floor(safeTotal / APPRECIATION_RULES.yellowEvery),
  );
  const red =
    safeTotal < APPRECIATION_RULES.redFrom
      ? 0
      : Math.min(
          APPRECIATION_RULES.redMax,
          Math.floor(
            (safeTotal - APPRECIATION_RULES.redFrom) / APPRECIATION_RULES.redEvery,
          ) + 1,
        );
  return { yellow, red, blue: safeTotal >= APPRECIATION_RULES.blueAt };
}
