import {
  BadGatewayException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { FacebookConfig } from '../../config/app.config';
import {
  FacebookCredentialsNotConfiguredError,
  FacebookCredentialsSingletonViolationError,
} from './facebook-credentials.errors';
import type { FacebookCredentials } from './entities/facebook-credentials.entity';
import type { FacebookCredentialsStatusDto } from './dto/facebook-credentials-status.dto';
import type { UpdateFacebookCredentialsDto } from './dto/update-facebook-credentials.dto';
import {
  FACEBOOK_CREDENTIALS_REPOSITORY,
  type IFacebookCredentialsRepository,
} from './facebook-credentials.repository';

interface FacebookTokenExchangeResponse {
  access_token?: string;
  expires_in?: number;
}

interface FacebookPageAccount {
  id?: string;
  access_token?: string;
}

interface FacebookAccountsResponse {
  data?: FacebookPageAccount[];
}

const FACEBOOK_GRAPH_API_URL = 'https://graph.facebook.com';
const LONG_LIVED_TOKEN_TTL_DAYS = 60;
const MILLISECONDS_IN_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class FacebookCredentialsService {
  private readonly logger = new Logger(FacebookCredentialsService.name);

  constructor(
    @Inject(FACEBOOK_CREDENTIALS_REPOSITORY)
    private readonly facebookCredentialsRepository: IFacebookCredentialsRepository,
    private readonly configService: ConfigService<
      { facebook: FacebookConfig },
      true
    >,
  ) {}

  async getPageToken(): Promise<string> {
    try {
      const credentials = await this.facebookCredentialsRepository.getCredentials();
      return credentials.pageAccessToken;
    } catch (error) {
      if (
        error instanceof FacebookCredentialsNotConfiguredError &&
        this.getFacebookConfig().accessToken.trim() !== ''
      ) {
        this.logger.warn(
          'Falling back to FACEBOOK_ACCESS_TOKEN because facebook_credentials is not initialized yet.',
        );
        return this.getFacebookConfig().accessToken.trim();
      }

      throw this.toRuntimeException(error);
    }
  }

  async refreshToken(): Promise<void> {
    const credentials = await this.getRequiredCredentials();
    const appCredentials = this.resolveAppCredentials(credentials);
    const exchangedToken = await this.exchangeUserToken(
      credentials.userAccessToken,
      appCredentials.appId,
      appCredentials.appSecret,
    );
    const longLivedUserToken = exchangedToken.access_token?.trim();

    if (!longLivedUserToken) {
      throw new BadGatewayException(
        'Facebook OAuth exchange did not return access_token',
      );
    }

    const pageAccessToken = await this.fetchPageAccessToken(longLivedUserToken);
    const refreshedAt = new Date();
    const expiresAt = new Date(
      refreshedAt.getTime() + LONG_LIVED_TOKEN_TTL_DAYS * MILLISECONDS_IN_DAY,
    );

    await this.facebookCredentialsRepository.updateTokens({
      appId: appCredentials.appId,
      appSecret: appCredentials.appSecret,
      userAccessToken: longLivedUserToken,
      pageAccessToken,
      tokenExpiresAt: expiresAt,
      lastRefreshedAt: refreshedAt,
    });

    this.logger.log(
      `Facebook token refreshed successfully. Expires at ${expiresAt.toISOString()}.`,
    );
  }

  async getStatus(): Promise<FacebookCredentialsStatusDto> {
    const credentials = await this.getRequiredCredentials();

    return this.toStatusDto(credentials);
  }

  async updateCredentialsFromInternalApi(
    dto: UpdateFacebookCredentialsDto,
  ): Promise<FacebookCredentialsStatusDto> {
    const existingCredentials = await this.getStoredCredentialsOrNull();
    const appCredentials = this.resolveAppCredentials(existingCredentials);
    const userAccessToken = dto.user_access_token.trim();
    const pageAccessToken =
      dto.page_access_token?.trim() ||
      (await this.fetchPageAccessToken(userAccessToken));
    const refreshedAt = new Date();
    const tokenExpiresAt = new Date(dto.expires_at);

    await this.facebookCredentialsRepository.updateTokens({
      appId: appCredentials.appId,
      appSecret: appCredentials.appSecret,
      userAccessToken,
      pageAccessToken,
      tokenExpiresAt,
      lastRefreshedAt: refreshedAt,
    });

    this.logger.log(
      `Facebook credentials updated via internal API. Expires at ${tokenExpiresAt.toISOString()}.`,
    );

    const updatedCredentials = await this.getRequiredCredentials();
    return this.toStatusDto(updatedCredentials);
  }

  private async getRequiredCredentials(): Promise<FacebookCredentials> {
    try {
      return await this.facebookCredentialsRepository.getCredentials();
    } catch (error) {
      throw this.toRuntimeException(error);
    }
  }

  private async getStoredCredentialsOrNull(): Promise<FacebookCredentials | null> {
    try {
      return await this.facebookCredentialsRepository.getCredentials();
    } catch (error) {
      if (error instanceof FacebookCredentialsNotConfiguredError) {
        return null;
      }

      throw this.toRuntimeException(error);
    }
  }

  private resolveAppCredentials(
    credentials: FacebookCredentials | null,
  ): { appId: string; appSecret: string } {
    const facebookConfig = this.getFacebookConfig();
    const appId = credentials?.appId?.trim() || facebookConfig.appId.trim();
    const appSecret =
      credentials?.appSecret?.trim() || facebookConfig.appSecret.trim();

    if (appId === '' || appSecret === '') {
      throw new InternalServerErrorException(
        'FACEBOOK_APP_ID and FACEBOOK_APP_SECRET must be configured before refreshing tokens',
      );
    }

    return { appId, appSecret };
  }

  private async exchangeUserToken(
    userAccessToken: string,
    appId: string,
    appSecret: string,
  ): Promise<FacebookTokenExchangeResponse> {
    const url = new URL(`${FACEBOOK_GRAPH_API_URL}/oauth/access_token`);

    url.search = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: userAccessToken,
    }).toString();

    return this.requestFacebook<FacebookTokenExchangeResponse>(url);
  }

  private async fetchPageAccessToken(userAccessToken: string): Promise<string> {
    const pageId = this.getFacebookConfig().pageId.trim();

    if (pageId === '') {
      throw new InternalServerErrorException(
        'FACEBOOK_PAGE_ID must be configured before resolving page access token',
      );
    }

    const url = new URL(`${FACEBOOK_GRAPH_API_URL}/v22.0/me/accounts`);
    url.search = new URLSearchParams({
      access_token: userAccessToken,
      fields: 'id,access_token',
    }).toString();

    const response = await this.requestFacebook<FacebookAccountsResponse>(url);
    const page = response.data?.find((entry) => entry.id === pageId);
    const pageAccessToken = page?.access_token?.trim();

    if (!pageAccessToken) {
      throw new BadGatewayException(
        `Facebook page token for page ${pageId} was not found in /me/accounts response`,
      );
    }

    return pageAccessToken;
  }

  private async requestFacebook<TResponse>(url: URL): Promise<TResponse> {
    const safeUrl = this.sanitizeFacebookUrl(url);

    try {
      const response = await fetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(10_000),
      });
      const rawText = await response.text();
      const parsed = this.parseJson(rawText);

      if (!response.ok) {
        this.logger.error(
          `Facebook credentials request failed: ${JSON.stringify({
            url: safeUrl,
            statusCode: response.status,
            responseBody: parsed,
          })}`,
        );

        throw new BadGatewayException(
          `Facebook Graph API request failed with status ${response.status}`,
        );
      }

      return parsed as TResponse;
    } catch (error: unknown) {
      if (error instanceof BadGatewayException) {
        throw error;
      }

      this.logger.error(
        `Facebook credentials request failed: ${JSON.stringify({
          url: safeUrl,
          error:
            error instanceof Error
              ? {
                  name: error.name,
                  message: error.message,
                  stack: error.stack,
                }
              : String(error),
        })}`,
      );

      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError')
      ) {
        throw new BadGatewayException('Facebook Graph API request timed out');
      }

      throw new BadGatewayException(
        error instanceof Error
          ? error.message
          : 'Unknown Facebook Graph API error',
      );
    }
  }

  private toStatusDto(
    credentials: FacebookCredentials,
  ): FacebookCredentialsStatusDto {
    return {
      user_access_token: credentials.userAccessToken,
      expires_at: credentials.tokenExpiresAt.toISOString(),
      last_refreshed_at: credentials.lastRefreshedAt.toISOString(),
      days_remaining: this.calculateDaysRemaining(credentials.tokenExpiresAt),
    };
  }

  private calculateDaysRemaining(expiresAt: Date): number {
    const millisecondsRemaining = expiresAt.getTime() - Date.now();

    return Math.max(0, Math.ceil(millisecondsRemaining / MILLISECONDS_IN_DAY));
  }

  private parseJson(rawText: string): unknown {
    if (rawText.trim() === '') {
      return {};
    }

    try {
      return JSON.parse(rawText) as unknown;
    } catch {
      return { rawText };
    }
  }

  private sanitizeFacebookUrl(url: URL): string {
    const sanitizedUrl = new URL(url.toString());

    for (const sensitiveKey of [
      'access_token',
      'client_secret',
      'fb_exchange_token',
    ]) {
      if (sanitizedUrl.searchParams.has(sensitiveKey)) {
        sanitizedUrl.searchParams.set(sensitiveKey, '[REDACTED]');
      }
    }

    return sanitizedUrl.toString();
  }

  private getFacebookConfig(): FacebookConfig {
    return this.configService.get('facebook', { infer: true });
  }

  private toRuntimeException(error: unknown): InternalServerErrorException {
    if (error instanceof FacebookCredentialsNotConfiguredError) {
      return new InternalServerErrorException(error.message);
    }

    if (error instanceof FacebookCredentialsSingletonViolationError) {
      this.logger.error(error.message);
      return new InternalServerErrorException(error.message);
    }

    if (error instanceof InternalServerErrorException) {
      return error;
    }

    return new InternalServerErrorException(
      error instanceof Error ? error.message : 'Unknown credentials error',
    );
  }
}
