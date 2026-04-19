import { Injectable, Logger } from '@nestjs/common';
import type { AbstractJob } from '../contracts/abstract-job';
import type { StepContext, StepProgressUpdate } from '../contracts/step-context';
import type { StepCursor } from '../contracts/step-cursor';
import { JobCancelledError } from '../errors/job-cancelled.error';
import { JobTimeoutError } from '../errors/job-timeout.error';
import { JobCancellationService } from './job-cancellation.service';
import { JobOutputService } from './job-output.service';
import { JobStepStateService } from './job-step-state.service';
import { ResumeManagerService } from './resume-manager.service';

@Injectable()
export class StepExecutorService {
  constructor(
    private readonly jobStepStateService: JobStepStateService,
    private readonly jobCancellationService: JobCancellationService,
    private readonly jobOutputService: JobOutputService,
    private readonly resumeManagerService: ResumeManagerService,
  ) {}

  async execute(
    job: AbstractJob,
    input: {
      jobRunId: string;
      payload?: Record<string, unknown>;
      timeoutMs: number;
    },
  ): Promise<Record<string, unknown> | null> {
    const abortController = new AbortController();
    const timeoutHandle = setTimeout(() => {
      abortController.abort(new JobTimeoutError(input.timeoutMs));
    }, input.timeoutMs);

    this.jobCancellationService.registerController(input.jobRunId, abortController);

    try {
      for (const step of job.steps.slice().sort((left, right) => left.order - right.order)) {
        await this.throwIfCancelled(input.jobRunId, abortController.signal);

        const existingStep = await this.jobStepStateService.findStep(
          input.jobRunId,
          step.name,
        );

        if (existingStep?.status === 'completed') {
          continue;
        }

        const stepState = await this.jobStepStateService.markRunning(
          input.jobRunId,
          step.name,
        );
        const cursor = await this.resumeManagerService.loadCursor(
          input.jobRunId,
          step,
        );
        const logger = new Logger(`${job.name}:${step.name}`);
        const context = this.buildContext({
          jobRunId: input.jobRunId,
          stepId: stepState.id,
          stepName: step.name,
          cursor,
          signal: abortController.signal,
          logger,
          ...(input.payload === undefined ? {} : { payload: input.payload }),
        });

        try {
          await job.executeStep(step.name, context);
          const finalCursor = await this.resumeManagerService.loadCursor(
            input.jobRunId,
            step,
          );

          await this.resumeManagerService.completeStep(
            input.jobRunId,
            step.name,
            finalCursor,
          );
        } catch (error) {
          await this.jobStepStateService.markFailed(
            input.jobRunId,
            step.name,
            resolveErrorMessage(error),
          );
          throw error;
        }
      }

      return this.jobOutputService.getOutput(input.jobRunId);
    } finally {
      clearTimeout(timeoutHandle);
      this.jobCancellationService.unregisterController(input.jobRunId);
    }
  }

  private buildContext(input: {
    jobRunId: string;
    stepId: string;
    stepName: string;
    payload?: Record<string, unknown>;
    cursor: StepCursor | null;
    signal: AbortSignal;
    logger: Logger;
  }): StepContext {
    return {
      jobRunId: input.jobRunId,
      stepId: input.stepId,
      cursor: input.cursor,
      signal: input.signal,
      logger: input.logger,
      ...(input.payload === undefined ? {} : { payload: input.payload }),
      setItemsTotal: async (itemsTotal: number) => {
        await this.throwIfCancelled(input.jobRunId, input.signal);
        await this.jobStepStateService.setItemsTotal(
          input.jobRunId,
          input.stepName,
          itemsTotal,
        );
      },
      saveProgress: async (update: StepProgressUpdate) => {
        await this.throwIfCancelled(input.jobRunId, input.signal);
        await this.resumeManagerService.saveProgress(
          input.jobRunId,
          input.stepName,
          update,
        );
      },
      setOutput: async (output: Record<string, unknown> | null) => {
        await this.throwIfCancelled(input.jobRunId, input.signal);
        await this.jobOutputService.setOutput(input.jobRunId, output);
      },
      mergeOutput: async (output: Record<string, unknown>) => {
        await this.throwIfCancelled(input.jobRunId, input.signal);
        await this.jobOutputService.mergeOutput(input.jobRunId, output);
      },
      throwIfCancelled: async () => {
        await this.throwIfCancelled(input.jobRunId, input.signal);
      },
    };
  }

  private async throwIfCancelled(
    jobRunId: string,
    signal: AbortSignal,
  ): Promise<void> {
    if (signal.aborted) {
      if (signal.reason instanceof JobTimeoutError) {
        throw signal.reason;
      }

      if (signal.reason instanceof Error) {
        throw signal.reason;
      }

      throw new JobCancelledError(
        typeof signal.reason === 'string'
          ? signal.reason
          : 'Job was cancelled',
      );
    }

    await this.jobCancellationService.throwIfCancellationRequested(jobRunId);
  }
}

const resolveErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
