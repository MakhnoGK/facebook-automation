import type { DataSourceOptions } from 'typeorm';
import type { DatabaseConfig } from '../config/database.config';
import { API_ENTITIES } from './entities';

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
  databaseConfig: DatabaseConfig,
  nodeEnv = 'development',
): DataSourceOptions => ({
  type: 'postgres',
  host: databaseConfig.host,
  port: databaseConfig.port,
  username: databaseConfig.user,
  password: databaseConfig.password,
  database: databaseConfig.name,
  entities: [...API_ENTITIES],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
  logging: nodeEnv === 'development',
});

export const createDatabaseConfigFromEnvironment = (
  environment: NodeJS.ProcessEnv,
): DatabaseConfig => ({
  host: environment['DATABASE_HOST'] ?? DEFAULT_DATABASE_HOST,
  port: parseDatabasePort(environment['DATABASE_PORT']),
  user: environment['DATABASE_USER'] ?? DEFAULT_DATABASE_USER,
  password: environment['DATABASE_PASSWORD'] ?? DEFAULT_DATABASE_PASSWORD,
  name: environment['DATABASE_NAME'] ?? DEFAULT_DATABASE_NAME,
});
