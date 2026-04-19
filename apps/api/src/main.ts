import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger, RequestMethod } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, raw, urlencoded } from 'express';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { globalValidationPipe } from './common/pipes/validation.pipe';
import { resolveUploadsRoot } from './common/storage/uploads-path';
import type { AppConfig } from './config/app.config';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  app.setGlobalPrefix('api', {
    exclude: [{ path: 'metrics', method: RequestMethod.GET }],
  });
  app.useGlobalPipes(globalValidationPipe);
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.enableCors();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Facebook Automation API')
    .setDescription('Admin and internal API for Facebook page automation')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDocument);

  app.use(
    '/api/posts/:id/upload-image',
    raw({
      limit: '10mb',
      type: ['image/png', 'image/jpeg'],
    }),
  );
  app.use(
    json({
      limit: '12mb',
    }),
  );
  app.use(
    urlencoded({
      extended: true,
      limit: '12mb',
    }),
  );

  app.useStaticAssets(resolveUploadsRoot(), {
    prefix: '/uploads',
  });

  const configService = app.get(ConfigService);
  const config = configService.get<AppConfig>('app');
  const port = config?.port ?? 3000;

  await app.listen(port);
  logger.log(`Application is running on port ${port}`);
}

bootstrap().catch((err: unknown) => {
  new Logger('Bootstrap').error(
    'Fatal error during bootstrap',
    err instanceof Error ? err.stack : String(err),
  );

  process.exit(1);
});
