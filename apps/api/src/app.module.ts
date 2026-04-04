import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { resolve } from 'node:path';
import { appConfig } from './config/app.config';
import { databaseConfig } from './config/database.config';

const repoRoot = resolve(process.cwd(), '../..');

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig],
      envFilePath: [
        resolve(repoRoot, '.env.local'),
        resolve(repoRoot, '.env.prod'),
        resolve(repoRoot, '.env'),
        resolve(process.cwd(), '.env.local'),
        resolve(process.cwd(), '.env.prod'),
        resolve(process.cwd(), '.env'),
      ],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService): TypeOrmModuleOptions =>
        config.get<TypeOrmModuleOptions>('database') ?? {},
    }),
  ],
})
export class AppModule {}
