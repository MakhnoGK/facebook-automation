import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiUsageEntity } from './entities/api-usage.entity';
import { ApiUsageController } from './api-usage.controller';
import { ApiUsageRepository } from './api-usage.repository';
import { ApiUsageService } from './api-usage.service';

@Module({
  imports: [TypeOrmModule.forFeature([ApiUsageEntity])],
  controllers: [ApiUsageController],
  providers: [ApiUsageService, ApiUsageRepository],
  exports: [ApiUsageService, ApiUsageRepository],
})
export class ApiUsageModule {}
