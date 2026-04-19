export class JobCancelledError extends Error {
  constructor(message = 'Job was cancelled') {
    super(message);
    this.name = JobCancelledError.name;
  }
}
