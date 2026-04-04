import { Module } from '@nestjs/common';
import {
  FACEBOOK_CLIENT_TOKEN,
} from '@facebook-automation/shared';
import { FacebookClient } from './facebook.client';

@Module({
  providers: [
    FacebookClient,
    {
      provide: FACEBOOK_CLIENT_TOKEN,
      useExisting: FacebookClient,
    },
  ],
  exports: [FACEBOOK_CLIENT_TOKEN],
})
export class FacebookModule {}
