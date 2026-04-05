import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FACEBOOK_CLIENT,
} from '@facebook-automation/shared';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import type { FacebookConfig } from '../../config/app.config';
import { PostsModule } from '../posts/posts.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { FacebookController } from './facebook.controller';
import { FacebookClient } from './clients/facebook.client';
import { MockFacebookClient } from './clients/mock-facebook.client';
import { PublishService } from './publish.service';

@Module({
  imports: [PostsModule, NotificationsModule],
  controllers: [FacebookController],
  providers: [
    {
      provide: FACEBOOK_CLIENT,
      inject: [ConfigService],
      useFactory: (
        config: ConfigService<{ facebook: FacebookConfig }, true>,
      ) => {
        const facebook = config.get('facebook', { infer: true });

        if (facebook.mockMode) {
          return new MockFacebookClient();
        }

        return new FacebookClient(facebook.pageId, facebook.accessToken);
      },
    },
    PublishService,
    ApiKeyGuard,
  ],
  exports: [FACEBOOK_CLIENT, PublishService],
})
export class FacebookModule {}
