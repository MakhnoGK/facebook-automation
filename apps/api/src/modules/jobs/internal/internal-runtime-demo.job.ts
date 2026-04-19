import { Injectable } from '@nestjs/common';
import { AbstractJob } from '../contracts/abstract-job';
import type { StepDefinition } from '../contracts/step-definition';
import type { StepContext } from '../contracts/step-context';

@Injectable()
export class InternalRuntimeDemoJob extends AbstractJob {
  readonly name = 'internal-runtime-demo';
  readonly timeoutMs = 60_000;
  readonly steps: StepDefinition[] = [
    {
      name: 'prepare',
      order: 1,
      resumeable: true,
    },
    {
      name: 'finalize',
      order: 2,
    },
  ];

  async executeStep(stepName: string, context: StepContext): Promise<void> {
    switch (stepName) {
      case 'prepare':
        await this.executePrepareStep(context);
        return;
      case 'finalize':
        await this.executeFinalizeStep(context);
        return;
      default:
        throw new Error(`Unknown step "${stepName}" for "${this.name}"`);
    }
  }

  private async executePrepareStep(context: StepContext): Promise<void> {
    const totalItems = parsePositiveInt(context.payload?.['totalItems'], 3);
    const delayMs = parsePositiveInt(context.payload?.['delayMs'], 0);
    const failAtIndex = parseOptionalInt(context.payload?.['failAtIndex']);

    await context.setItemsTotal(totalItems);

    const startIndex = (context.cursor?.lastProcessedIndex ?? -1) + 1;

    for (let index = startIndex; index < totalItems; index += 1) {
      await context.throwIfCancelled();

      if (delayMs > 0) {
        await wait(delayMs);
      }

      if (failAtIndex === index) {
        throw new Error(`Forced failure at index ${index}`);
      }

      await context.saveProgress({
        itemsTotal: totalItems,
        itemsDone: index + 1,
        cursor: {
          lastProcessedIndex: index,
          metadata: {
            processedAt: new Date().toISOString(),
          },
        },
      });
    }

    await context.mergeOutput({
      preparedItems: totalItems,
    });
  }

  private async executeFinalizeStep(context: StepContext): Promise<void> {
    if (context.payload?.['failStep'] === 'finalize') {
      throw new Error('Forced failure in finalize step');
    }

    await context.throwIfCancelled();
    await context.mergeOutput({
      demoCompletedAt: new Date().toISOString(),
      sourceJob: this.name,
    });
  }
}

const wait = async (delayMs: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });

const parsePositiveInt = (value: unknown, fallback: number): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.max(0, Math.trunc(value));
};

const parseOptionalInt = (value: unknown): number | null => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }

  return Math.trunc(value);
};
