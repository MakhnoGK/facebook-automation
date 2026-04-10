import { ServiceUnavailableException } from '@nestjs/common';

export class FacebookApiException extends ServiceUnavailableException {
  constructor(message: string) {
    super(`Facebook API error: ${message}`);
  }
}
