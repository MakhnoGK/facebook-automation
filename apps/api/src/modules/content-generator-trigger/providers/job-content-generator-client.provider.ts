import { forwardRef, Inject, Injectable } from '@nestjs/common';
import type {
  IContentGeneratorClient,
  TriggerFromSuggestionPayload,
} from '../interfaces/content-generator-client.interface';
import { JobRunnerService } from '../../jobs/services/job-runner.service';
import { JobsRegistryService } from '../../jobs/jobs-registry.service';
import { PRODUCTION_JOB_NAMES } from '../../jobs/constants/production-job.constants';

@Injectable()
export class JobContentGeneratorClient implements IContentGeneratorClient {
  constructor(
    @Inject(forwardRef(() => JobsRegistryService))
    private readonly jobsRegistryService: JobsRegistryService,
    @Inject(forwardRef(() => JobRunnerService))
    private readonly jobRunnerService: JobRunnerService,
  ) {}

  async triggerFromSuggestion(
    payload: TriggerFromSuggestionPayload,
  ): Promise<void> {
    const job = this.jobsRegistryService.findByName(
      PRODUCTION_JOB_NAMES.CONTENT_GENERATOR,
    );

    if (job === null) {
      throw new Error('Content generator job is not registered');
    }

    await this.jobRunnerService.run(job, {
      triggerSource: 'http',
      payload: {
        source: payload.source,
        suggestionIds: [payload.suggestionId],
      },
    });
  }
}
