import { Logger } from '@nestjs/common';
import type { IFacebookClient, PostInsightsResult } from '@facebook-automation/shared';
import { FacebookCredentialsService } from '../../credentials/facebook-credentials.service';
import {
  FacebookApiException,
} from '../exceptions/facebook-api.exception';
import {
  FacebookRejectedException,
} from '../exceptions/facebook-rejected.exception';

interface FacebookGraphErrorPayload {
  message?: string;
  type?: string;
  code?: number;
  error_subcode?: number;
  fbtrace_id?: string;
}

interface FacebookGraphErrorResponse {
  error?: FacebookGraphErrorPayload;
}

interface FacebookGraphIdentifierResponse {
  id: string;
}

interface FacebookGraphSummary {
  total_count?: number;
}

interface FacebookGraphInsightValue {
  value?: number | Record<string, number>;
}

interface FacebookGraphInsightMetric {
  name?: string;
  values?: FacebookGraphInsightValue[];
}

interface FacebookGraphInsightsResponse {
  insights?: {
    data?: FacebookGraphInsightMetric[];
  };
  comments?: {
    summary?: FacebookGraphSummary;
  };
  shares?: {
    count?: number;
  };
}

export class FacebookClient implements IFacebookClient {
  private readonly logger = new Logger(FacebookClient.name);

  constructor(
    private readonly pageId: string,
    private readonly facebookCredentialsService: FacebookCredentialsService,
  ) {}

  async publishPost(
    text: string,
    imageBuffer?: Buffer,
    imageMimeType?: string,
  ): Promise<{ fbPostId: string }> {
    if (imageBuffer && imageMimeType) {
      const photoId = await this.uploadPhoto(imageBuffer, imageMimeType);
      const post = await this.postGraph<FacebookGraphIdentifierResponse>(
        `/${this.pageId}/feed`,
        {
          message: text,
          attached_media: JSON.stringify([{ media_fbid: photoId }]),
        },
      );

      return { fbPostId: post.id };
    }

    const post = await this.postGraph<FacebookGraphIdentifierResponse>(
      `/${this.pageId}/feed`,
      {
        message: text,
      },
    );

    return { fbPostId: post.id };
  }

  async hideComment(fbCommentId: string): Promise<void> {
    await this.postGraph<FacebookGraphIdentifierResponse>(`/${fbCommentId}`, {
      is_hidden: 'true',
    });
  }

  async replyToComment(
    fbCommentId: string,
    text: string,
  ): Promise<{ fbReplyId: string }> {
    const reply = await this.postGraph<FacebookGraphIdentifierResponse>(
      `/${fbCommentId}/comments`,
      {
        message: text,
      },
    );

    return { fbReplyId: reply.id };
  }

  async getInsights(fbPostId: string): Promise<PostInsightsResult> {
    const response = await this.getGraph<FacebookGraphInsightsResponse>(
      `/${fbPostId}`,
      {
        fields:
          'insights.metric(post_impressions_unique,post_impressions,post_reactions_by_type_total),comments.summary(true),shares',
      },
    );

    const metrics = new Map<string, FacebookGraphInsightMetric>();
    for (const metric of response.insights?.data ?? []) {
      if (metric.name) {
        metrics.set(metric.name, metric);
      }
    }

    const reach = this.getNumericMetric(metrics, 'post_impressions_unique');
    const impressions = this.getNumericMetric(metrics, 'post_impressions');
    const reactionsByType = this.getObjectMetric(
      metrics,
      'post_reactions_by_type_total',
    );
    const reactionsLike = reactionsByType['like'] ?? 0;
    const reactionsLove = reactionsByType['love'] ?? 0;
    const reactionsWow = reactionsByType['wow'] ?? 0;
    const reactions = Object.values(reactionsByType).reduce(
      (sum, value) => sum + value,
      0,
    );
    const comments = response.comments?.summary?.total_count ?? 0;
    const shares = response.shares?.count ?? 0;
    const engagementRate =
      reach > 0 ? Number(((reactions + comments + shares) / reach).toFixed(4)) : 0;

    return {
      reach,
      impressions,
      reactions,
      reactionsLike,
      reactionsLove,
      reactionsWow,
      comments,
      shares,
      engagementRate,
    };
  }

  private getNumericMetric(
    metrics: Map<string, FacebookGraphInsightMetric>,
    metricName: string,
  ): number {
    const value = metrics.get(metricName)?.values?.[0]?.value;
    return typeof value === 'number' ? value : 0;
  }

  private getObjectMetric(
    metrics: Map<string, FacebookGraphInsightMetric>,
    metricName: string,
  ): Record<string, number> {
    const value = metrics.get(metricName)?.values?.[0]?.value;
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }

    return Object.entries(value).reduce<Record<string, number>>(
      (result, [key, metricValue]) => {
        result[key.toLowerCase()] =
          typeof metricValue === 'number' ? metricValue : 0;
        return result;
      },
      {},
    );
  }

  private async postGraph<TResponse>(
    path: string,
    payload: Record<string, string>,
  ): Promise<TResponse> {
    return this.requestGraph<TResponse>('POST', path, payload);
  }

  private async postGraphMultipart<TResponse>(
    path: string,
    formData: FormData,
  ): Promise<TResponse> {
    const accessToken = await this.facebookCredentialsService.getPageToken();
    formData.append('access_token', accessToken);
    const payload = Array.from(formData.entries()).reduce<
      Record<string, string>
    >((result, [key, value]) => {
      result[key] = typeof value === 'string' ? value : '[binary]';
      return result;
    }, {});
    const url = new URL(`https://graph.facebook.com/v22.0${path}`);

    try {
      const response = await fetch(url, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(10_000),
      });
      const rawText = await response.text();
      const parsed = this.parseJson(rawText);

      if (!response.ok) {
        this.logGraphError({
          method: 'POST',
          path,
          payload,
          statusCode: response.status,
          responseBody: parsed,
        });

        const errorMessage =
          this.extractGraphErrorMessage(parsed) ?? response.statusText;

        if (response.status >= 400 && response.status < 500) {
          throw new FacebookRejectedException(errorMessage);
        }

        throw new FacebookApiException(errorMessage);
      }

      return parsed as TResponse;
    } catch (error: unknown) {
      if (
        error instanceof FacebookRejectedException ||
        error instanceof FacebookApiException
      ) {
        throw error;
      }

      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError')
      ) {
        this.logGraphError({
          method: 'POST',
          path,
          payload,
          statusCode: 'timeout',
          responseBody: null,
          error,
        });
        throw new FacebookApiException('Request timeout');
      }

      this.logGraphError({
        method: 'POST',
        path,
        payload,
        statusCode: 'network_error',
        responseBody: null,
        error,
      });

      throw new FacebookApiException(
        error instanceof Error ? error.message : 'Unknown Facebook API error',
      );
    }
  }

  private async getGraph<TResponse>(
    path: string,
    payload: Record<string, string>,
  ): Promise<TResponse> {
    return this.requestGraph<TResponse>('GET', path, payload);
  }

  private async requestGraph<TResponse>(
    method: 'GET' | 'POST',
    path: string,
    payload: Record<string, string>,
  ): Promise<TResponse> {
    const accessToken = await this.facebookCredentialsService.getPageToken();
    const params = new URLSearchParams({
      ...payload,
      access_token: accessToken,
    });
    const url = new URL(`https://graph.facebook.com/v22.0${path}`);
    if (method === 'GET') {
      url.search = params.toString();
    }

    try {
      const requestInit: RequestInit = {
        method,
        signal: AbortSignal.timeout(10_000),
      };

      if (method === 'POST') {
        requestInit.body = params;
        requestInit.headers = {
          'Content-Type': 'application/x-www-form-urlencoded',
        };
      }

      const response = await fetch(url, requestInit);
      const rawText = await response.text();
      const parsed = this.parseJson(rawText);

      if (!response.ok) {
        this.logGraphError({
          method,
          path,
          payload,
          statusCode: response.status,
          responseBody: parsed,
        });

        const errorMessage =
          this.extractGraphErrorMessage(parsed) ?? response.statusText;

        if (response.status >= 400 && response.status < 500) {
          throw new FacebookRejectedException(errorMessage);
        }

        throw new FacebookApiException(errorMessage);
      }

      return parsed as TResponse;
    } catch (error: unknown) {
      if (
        error instanceof FacebookRejectedException ||
        error instanceof FacebookApiException
      ) {
        throw error;
      }

      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError')
      ) {
        this.logGraphError({
          method,
          path,
          payload,
          statusCode: 'timeout',
          responseBody: null,
          error,
        });
        throw new FacebookApiException('Request timeout');
      }

      this.logGraphError({
        method,
        path,
        payload,
        statusCode: 'network_error',
        responseBody: null,
        error,
      });

      throw new FacebookApiException(
        error instanceof Error ? error.message : 'Unknown Facebook API error',
      );
    }
  }

  private async uploadPhoto(
    imageBuffer: Buffer,
    imageMimeType: string,
  ): Promise<string> {
    const formData = new FormData();
    const extension = this.mimeTypeToExtension(imageMimeType);
    const bytes = new Uint8Array(imageBuffer.length);

    bytes.set(imageBuffer);

    formData.append(
      'source',
      new Blob([bytes], { type: imageMimeType }),
      `upload.${extension}`,
    );
    formData.append('published', 'false');

    const photo = await this.postGraphMultipart<FacebookGraphIdentifierResponse>(
      `/${this.pageId}/photos`,
      formData,
    );

    return photo.id;
  }

  private mimeTypeToExtension(imageMimeType: string): string {
    switch (imageMimeType) {
      case 'image/jpeg':
        return 'jpg';
      case 'image/png':
        return 'png';
      case 'image/webp':
        return 'webp';
      default:
        throw new FacebookApiException(
          `Unsupported image mime type: ${imageMimeType}`,
        );
    }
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

  private extractGraphErrorMessage(payload: unknown): string | null {
    if (!payload || typeof payload !== 'object') {
      return null;
    }

    const graphPayload = payload as FacebookGraphErrorResponse;
    return graphPayload.error?.message?.trim() || null;
  }

  private logGraphError(context: {
    method: 'GET' | 'POST';
    path: string;
    payload: Record<string, string>;
    statusCode: number | 'timeout' | 'network_error';
    responseBody: unknown;
    error?: unknown;
  }): void {
    const { access_token: _ignored, ...safePayload } = {
      ...context.payload,
      access_token: '[REDACTED]',
    };

    this.logger.error('Facebook Graph API request failed', {
      method: context.method,
      path: context.path,
      statusCode: context.statusCode,
      payload: safePayload,
      responseBody: context.responseBody,
      error:
        context.error instanceof Error
          ? {
              name: context.error.name,
              message: context.error.message,
              stack: context.error.stack,
            }
          : context.error,
    });
  }
}
