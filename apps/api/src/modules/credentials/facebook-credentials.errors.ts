export class FacebookCredentialsNotConfiguredError extends Error {
  constructor() {
    super('Facebook credentials are not initialized');
  }
}

export class FacebookCredentialsSingletonViolationError extends Error {
  constructor(recordsCount: number) {
    super(
      `Expected exactly one facebook_credentials record, found ${recordsCount}`,
    );
  }
}
