import { registerAs } from '@nestjs/config';

export interface AppConfig {
  readonly port: number;
  appUrl: string;
  adminUrl: string;
  nodeEnv: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  internalApiKey: string;
  n8nWebhookUrl: string;
}

export interface FacebookConfig {
  pageId: string;
  appId: string;
  appSecret: string;
  accessToken: string;
  mockMode: boolean;
}

export interface NotificationsConfig {
  telegramBotToken: string;
  telegramChatId: string;
}

export const appConfig = registerAs('app', (): AppConfig => {
  const port = parseInt(process.env['PORT'] ?? '3000', 10);

  return {
    appUrl: process.env['APP_URL'] ?? `http://localhost:${port}`,
    adminUrl: process.env['ADMIN_URL'] ?? 'http://localhost:5173',
    nodeEnv: process.env['NODE_ENV'] ?? 'development',
    port,
    jwtSecret: process.env['JWT_SECRET'] ?? '',
    jwtExpiresIn: process.env['JWT_EXPIRES_IN'] ?? '7d',
    internalApiKey: process.env['INTERNAL_API_KEY'] ?? '',
    n8nWebhookUrl: process.env['N8N_WEBHOOK_URL'] ?? '',
  };
});

export const facebookConfig = registerAs(
  'facebook',
  (): FacebookConfig => ({
    pageId: process.env['FACEBOOK_PAGE_ID'] ?? '',
    appId: process.env['FACEBOOK_APP_ID'] ?? '',
    appSecret: process.env['FACEBOOK_APP_SECRET'] ?? '',
    accessToken: process.env['FACEBOOK_ACCESS_TOKEN'] ?? '',
    mockMode: process.env['FACEBOOK_MOCK_MODE'] !== 'false',
  }),
);

export const notificationsConfig = registerAs(
  'notifications',
  (): NotificationsConfig => ({
    telegramBotToken: process.env['TELEGRAM_BOT_TOKEN'] ?? '',
    telegramChatId: process.env['TELEGRAM_CHAT_ID'] ?? '',
  }),
);
