export class JobTimeoutError extends Error {
  constructor(
    readonly timeoutMs: number,
    message = `Job exceeded timeout ${timeoutMs}ms`,
  ) {
    super(message);
    this.name = JobTimeoutError.name;
  }
}
