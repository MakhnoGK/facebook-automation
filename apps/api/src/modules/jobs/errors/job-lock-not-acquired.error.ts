export class JobLockNotAcquiredError extends Error {
  constructor(jobName: string) {
    super(`Advisory lock was not acquired for job "${jobName}"`);
    this.name = JobLockNotAcquiredError.name;
  }
}
