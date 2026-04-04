import type { DataSourceOptions } from 'typeorm';

const DEFAULT_DATABASE_PORT = 5432;
const DEFAULT_DATABASE_NAME = 'facebook_automation';
const DEFAULT_DATABASE_HOST = 'localhost';
const DEFAULT_DATABASE_PASSWORD = 'password';
const DEFAULT_DATABASE_USER = 'postgres';

const parseDatabasePort = (value: string | undefined): number => {
  if (!value) {
    return DEFAULT_DATABASE_PORT;
  }

  const parsedPort = Number.parseInt(value, 10);

  return Number.isNaN(parsedPort) ? DEFAULT_DATABASE_PORT : parsedPort;
};

export const createDatabaseOptions = (
  environment: NodeJS.ProcessEnv,
): DataSourceOptions => ({
  type: 'postgres',
  host: environment['DATABASE_HOST'] ?? DEFAULT_DATABASE_HOST,
  port: parseDatabasePort(environment['DATABASE_PORT']),
  username: environment['DATABASE_USER'] ?? DEFAULT_DATABASE_USER,
  password: environment['DATABASE_PASSWORD'] ?? DEFAULT_DATABASE_PASSWORD,
  database: environment['DATABASE_NAME'] ?? DEFAULT_DATABASE_NAME,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
  logging: environment['NODE_ENV'] === 'development',
});
