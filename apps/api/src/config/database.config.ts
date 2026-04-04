import { registerAs } from '@nestjs/config';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { createDatabaseOptions } from '../database/database-options';

export const databaseConfig = registerAs(
  'database',
  (): TypeOrmModuleOptions => createDatabaseOptions(process.env) as TypeOrmModuleOptions,
);
