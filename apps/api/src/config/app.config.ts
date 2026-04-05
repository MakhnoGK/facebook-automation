import { registerAs } from '@nestjs/config';

export interface AppConfig {
  readonly port: number;
  nodeEnv: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  internalApiKey: string;
}

export const appConfig = registerAs('app', (): AppConfig => {
  const port = parseInt(process.env['PORT'] ?? '3000', 10);

  return {
    nodeEnv: process.env['NODE_ENV'] ?? 'development',
    port,
    jwtSecret: process.env['JWT_SECRET'] ?? '',
    jwtExpiresIn: process.env['JWT_EXPIRES_IN'] ?? '7d',
    internalApiKey: process.env['INTERNAL_API_KEY'] ?? '',
  };
});
