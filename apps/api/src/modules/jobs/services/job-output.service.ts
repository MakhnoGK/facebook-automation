import { Injectable } from '@nestjs/common';
import { JobRunStateService } from './job-run-state.service';

@Injectable()
export class JobOutputService {
  constructor(private readonly jobRunStateService: JobRunStateService) {}

  async setOutput(
    jobRunId: string,
    output: Record<string, unknown> | null,
  ): Promise<void> {
    await this.jobRunStateService.setOutput(jobRunId, output);
  }

  async mergeOutput(
    jobRunId: string,
    output: Record<string, unknown>,
  ): Promise<void> {
    await this.jobRunStateService.mergeOutput(jobRunId, output);
  }

  async getOutput(
    jobRunId: string,
  ): Promise<Record<string, unknown> | null> {
    return this.jobRunStateService.getOutput(jobRunId);
  }
}
