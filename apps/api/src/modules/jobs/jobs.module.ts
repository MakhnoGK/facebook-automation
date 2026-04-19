import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobConfigEntity } from './entities/job-config.entity';
import { JobRunEntity } from './entities/job-run.entity';
import { JobStepEntity } from './entities/job-step.entity';
import { JobsRegistryService } from './jobs-registry.service';

@Module({
  imports: [TypeOrmModule.forFeature([JobConfigEntity, JobRunEntity, JobStepEntity])],
  providers: [JobsRegistryService],
  exports: [JobsRegistryService, TypeOrmModule],
})
export class JobsModule {}
