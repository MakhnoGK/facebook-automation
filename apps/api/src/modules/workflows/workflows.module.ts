import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { WorkflowOperationEntity } from './entities/workflow-operation.entity';
import { WorkflowRunEntity } from './entities/workflow-run.entity';
import { WorkflowsController } from './workflows.controller';
import { WorkflowRunsRepository } from './workflows.repository';
import { WorkflowsService } from './workflows.service';

@Module({
  imports: [TypeOrmModule.forFeature([WorkflowRunEntity, WorkflowOperationEntity])],
  controllers: [WorkflowsController],
  providers: [WorkflowsService, WorkflowRunsRepository, ApiKeyGuard],
  exports: [WorkflowsService, WorkflowRunsRepository],
})
export class WorkflowsModule {}
