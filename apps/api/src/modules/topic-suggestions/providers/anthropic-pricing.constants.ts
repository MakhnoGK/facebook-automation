// Manually maintained Anthropic pricing table. Update these values if Anthropic changes pricing.
export const ANTHROPIC_PRICING = {
  'claude-sonnet-4-5': { input: 3.0, output: 15.0 },
  'claude-opus-4-5': { input: 15.0, output: 75.0 },
  'claude-haiku-4-5': { input: 1.0, output: 5.0 },
} as const;

export const WEB_SEARCH_COST_USD = 0.01;
