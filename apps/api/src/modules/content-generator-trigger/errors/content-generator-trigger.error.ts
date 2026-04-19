export class ContentGeneratorTriggerError extends Error {
  readonly statusCode: number | null;
  readonly responseBody: string | null;

  constructor(
    message: string,
    options: {
      statusCode?: number | null;
      responseBody?: string | null;
      cause?: unknown;
    } = {},
  ) {
    super(message);
    this.name = 'ContentGeneratorTriggerError';
    this.statusCode = options.statusCode ?? null;
    this.responseBody = options.responseBody ?? null;

    if (options.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}
