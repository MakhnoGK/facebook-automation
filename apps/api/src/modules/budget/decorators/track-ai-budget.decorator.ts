import { SetMetadata } from '@nestjs/common';
import type { BudgetTrackRequest } from '../types/budget.types';

export const TRACK_AI_BUDGET_METADATA_KEY = 'track-ai-budget';

export const TrackAiBudget = (config: BudgetTrackRequest): MethodDecorator =>
  SetMetadata(TRACK_AI_BUDGET_METADATA_KEY, config);
