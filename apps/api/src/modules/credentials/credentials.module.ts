import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InternalApiKeyGuard } from '../../common/guards/internal-api-key.guard';
import { CredentialsController } from './credentials.controller';
import { FacebookCredentialsEntity } from './entities/facebook-credentials.entity';
import { FacebookCredentialsRepository } from './facebook-credentials.repository';
import { FACEBOOK_CREDENTIALS_REPOSITORY } from './facebook-credentials.repository';
import { FacebookCredentialsService } from './facebook-credentials.service';

@Module({
  imports: [TypeOrmModule.forFeature([FacebookCredentialsEntity])],
  controllers: [CredentialsController],
  providers: [
    FacebookCredentialsService,
    FacebookCredentialsRepository,
    InternalApiKeyGuard,
    {
      provide: FACEBOOK_CREDENTIALS_REPOSITORY,
      useExisting: FacebookCredentialsRepository,
    },
  ],
  exports: [FacebookCredentialsService],
})
export class CredentialsModule {}
