import type { JobTriggerSource } from '../contracts/job-runner.interface';

export interface JobQueuePayload {
  jobName: string;
  triggerSource: JobTriggerSource;
  jobRunId?: string;
  parentRunId?: string;
  payload?: Record<string, unknown>;
}
