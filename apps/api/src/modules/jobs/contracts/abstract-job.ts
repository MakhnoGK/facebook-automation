import type { StepContext } from './step-context';
import type { StepDefinition } from './step-definition';

export abstract class AbstractJob {
  abstract readonly name: string;
  abstract readonly steps: StepDefinition[];
  abstract readonly timeoutMs: number;
  readonly onSuccess?: string | string[];

  abstract executeStep(stepName: string, context: StepContext): Promise<void>;
}
