import { ValidationPipe } from '@nestjs/common';

/**
 * Pre-configured global ValidationPipe.
 * - whitelist: strips unknown properties
 * - forbidNonWhitelisted: throws on unknown properties
 * - transform: auto-transforms payloads to DTO class instances
 */
export const globalValidationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: {
    enableImplicitConversion: false,
  },
});
