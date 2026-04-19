import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { NotificationsModule } from '../notifications/notifications.module';
import { JobConfigEntity } from './entities/job-config.entity';
import { JobRunEntity } from './entities/job-run.entity';
import { JobStepEntity } from './entities/job-step.entity';
import { InternalRuntimeDemoJob } from './internal/internal-runtime-demo.job';
import { JOB_DEFINITION_TOKEN } from './jobs.tokens';
import { JobsController } from './jobs.controller';
import { JobsRegistryService } from './jobs-registry.service';
import { JobsRepository } from './jobs.repository';
import { JobsService } from './jobs.service';
import { ChainOrchestratorService } from './services/chain-orchestrator.service';
import { JobCancellationService } from './services/job-cancellation.service';
import { JobLockService } from './services/job-lock.service';
import { JobOutputService } from './services/job-output.service';
import { JobRunnerService } from './services/job-runner.service';
import { JobRunStateService } from './services/job-run-state.service';
import { JobsRuntimeService } from './services/jobs-runtime.service';
import { JobsSchedulerService } from './services/jobs-scheduler.service';
import { JobStepStateService } from './services/job-step-state.service';
import { ResumeManagerService } from './services/resume-manager.service';
import { StepExecutorService } from './services/step-executor.service';

@Module({
  imports: [
    ConfigModule,
    NotificationsModule,
    TypeOrmModule.forFeature([JobConfigEntity, JobRunEntity, JobStepEntity]),
  ],
  controllers: [JobsController],
  providers: [
    ApiKeyGuard,
    InternalRuntimeDemoJob,
    {
      provide: JOB_DEFINITION_TOKEN,
      useFactory: (internalRuntimeDemoJob: InternalRuntimeDemoJob) => [
        internalRuntimeDemoJob,
      ],
      inject: [InternalRuntimeDemoJob],
    },
    JobsRegistryService,
    JobsRepository,
    JobsService,
    JobRunStateService,
    JobStepStateService,
    JobOutputService,
    JobCancellationService,
    ResumeManagerService,
    JobLockService,
    StepExecutorService,
    JobRunnerService,
    JobsSchedulerService,
    ChainOrchestratorService,
    JobsRuntimeService,
  ],
  exports: [JobsRegistryService, JobsService, JobRunnerService, TypeOrmModule],
})
export class JobsModule {}
