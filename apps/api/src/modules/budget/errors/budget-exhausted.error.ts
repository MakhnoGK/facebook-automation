export class BudgetExhaustedError extends Error {
  constructor(
    readonly provider: string,
    readonly currentSpendUsd: number,
    readonly dailyLimitUsd: number,
  ) {
    super(
      `Daily budget exhausted for ${provider}: ${currentSpendUsd.toFixed(6)} / ${dailyLimitUsd.toFixed(6)} USD`,
    );
    this.name = BudgetExhaustedError.name;
  }
}
