import { Inject, Injectable, Optional } from '@nestjs/common';
import { JOB_DEFINITION_TOKEN } from './jobs.tokens';
import { AbstractJob } from './contracts/abstract-job';

@Injectable()
export class JobsRegistryService {
  private readonly jobs: Map<string, AbstractJob>;

  constructor(
    @Optional()
    @Inject(JOB_DEFINITION_TOKEN)
    jobDefinitions: AbstractJob[] = [],
  ) {
    this.jobs = new Map(jobDefinitions.map((job) => [job.name, job]));
  }

  getAll(): AbstractJob[] {
    return [...this.jobs.values()];
  }

  findByName(name: string): AbstractJob | null {
    return this.jobs.get(name) ?? null;
  }
}
