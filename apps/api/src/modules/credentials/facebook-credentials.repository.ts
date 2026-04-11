import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { FacebookCredentials } from './entities/facebook-credentials.entity';
import { FacebookCredentialsEntity } from './entities/facebook-credentials.entity';
import {
  FacebookCredentialsNotConfiguredError,
  FacebookCredentialsSingletonViolationError,
} from './facebook-credentials.errors';

export interface UpdateFacebookTokensRepositoryDto {
  appId: string;
  appSecret: string;
  userAccessToken: string;
  pageAccessToken: string;
  tokenExpiresAt: Date;
  lastRefreshedAt: Date;
}

export interface IFacebookCredentialsRepository {
  getCredentials(): Promise<FacebookCredentials>;
  updateTokens(dto: UpdateFacebookTokensRepositoryDto): Promise<void>;
}

export const FACEBOOK_CREDENTIALS_REPOSITORY = 'IFacebookCredentialsRepository';

@Injectable()
export class FacebookCredentialsRepository
  implements IFacebookCredentialsRepository
{
  constructor(
    @InjectRepository(FacebookCredentialsEntity)
    private readonly facebookCredentialsRepository: Repository<FacebookCredentialsEntity>,
  ) {}

  async getCredentials(): Promise<FacebookCredentials> {
    const credentials = await this.getSingletonCredentialsOrNull();

    if (!credentials) {
      throw new FacebookCredentialsNotConfiguredError();
    }

    return credentials;
  }

  async updateTokens(dto: UpdateFacebookTokensRepositoryDto): Promise<void> {
    const existing = await this.getSingletonCredentialsOrNull();
    const entity = existing
      ? this.facebookCredentialsRepository.merge(existing, dto)
      : this.facebookCredentialsRepository.create(dto);

    await this.facebookCredentialsRepository.save(entity);
  }

  private async getSingletonCredentialsOrNull(): Promise<FacebookCredentialsEntity | null> {
    const credentials = await this.facebookCredentialsRepository.find({
      order: { id: 'ASC' },
      take: 2,
    });

    if (credentials.length > 1) {
      throw new FacebookCredentialsSingletonViolationError(credentials.length);
    }

    return credentials[0] ?? null;
  }
}
