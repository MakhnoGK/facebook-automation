import { registerAs } from '@nestjs/config';

export interface AppConfig {
  nodeEnv: string;
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
}

export const appConfig = registerAs('app', (): AppConfig => {
  const port = parseInt(process.env['PORT'] ?? '3000', 10);
  const jwtSecret = process.env['JWT_SECRET'];
  const jwtExpiresIn = process.env['JWT_EXPIRES_IN'] ?? '7d';

  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required');
  }

  return {
    nodeEnv: process.env['NODE_ENV'] ?? 'development',
    port,
    jwtSecret,
    jwtExpiresIn,
  };
});
