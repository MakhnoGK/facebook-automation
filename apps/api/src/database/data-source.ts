import 'reflect-metadata';
import { DataSource } from 'typeorm';
import {
  createDatabaseConfigFromEnvironment,
  createDatabaseOptions,
} from './database-options';

const databaseConfig = createDatabaseConfigFromEnvironment(process.env);
const nodeEnv = process.env['NODE_ENV'] ?? 'development';

export default new DataSource(createDatabaseOptions(databaseConfig, nodeEnv));
