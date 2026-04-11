# WorkflowsModule Phase 3.4 Context

Actual repo paths differ from the original prompt:

- Backend module is at `apps/api/src/modules/workflows/`
- Frontend app is at `apps/admin/src/`
- Shared enums are in `packages/shared/src/enums.ts`

## 1. Shared enums

From [enums.ts](/Users/hryhorii.khyzhniakov/projects/facebook-automation/packages/shared/src/enums.ts:60):

```ts
export enum WorkflowRunStatus {
  RUNNING = 'running',
  COMPLETED = 'completed',
  BUDGET_PAUSED = 'budget_paused',
  ERROR_PAUSED = 'error_paused',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum WorkflowOperationStatus {
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}
```

## 2. File trees

### `apps/api/src/modules/workflows/`

```text
apps/api/src/modules/workflows
apps/api/src/modules/workflows/dto
apps/api/src/modules/workflows/dto/create-workflow-operation.dto.ts
apps/api/src/modules/workflows/dto/create-workflow-run.dto.ts
apps/api/src/modules/workflows/dto/update-workflow-run.dto.ts
apps/api/src/modules/workflows/entities
apps/api/src/modules/workflows/entities/workflow-operation.entity.ts
apps/api/src/modules/workflows/entities/workflow-run.entity.ts
apps/api/src/modules/workflows/exceptions
apps/api/src/modules/workflows/exceptions/workflow-run-not-found.exception.ts
apps/api/src/modules/workflows/workflows.controller.ts
apps/api/src/modules/workflows/workflows.module.ts
apps/api/src/modules/workflows/workflows.repository.ts
apps/api/src/modules/workflows/workflows.service.ts
```

### `apps/admin/src/`

```text
apps/admin/src
apps/admin/src/App.tsx
apps/admin/src/components
apps/admin/src/components/layout
apps/admin/src/components/layout/AppLayout.tsx
apps/admin/src/components/layout/Sidebar.tsx
apps/admin/src/components/posts
apps/admin/src/components/posts/PostCard.tsx
apps/admin/src/components/posts/PostEditor.tsx
apps/admin/src/components/posts/PostsQueue.tsx
apps/admin/src/components/posts/RejectDialog.tsx
apps/admin/src/components/posts/ScoreDisplay.tsx
apps/admin/src/components/posts/StatsBar.tsx
apps/admin/src/components/ui
apps/admin/src/components/ui/alert-dialog.tsx
apps/admin/src/components/ui/badge.tsx
apps/admin/src/components/ui/button.tsx
apps/admin/src/components/ui/card.tsx
apps/admin/src/components/ui/collapsible.tsx
apps/admin/src/components/ui/dialog.tsx
apps/admin/src/components/ui/input.tsx
apps/admin/src/components/ui/pagination.tsx
apps/admin/src/components/ui/select.tsx
apps/admin/src/components/ui/separator.tsx
apps/admin/src/components/ui/sheet.tsx
apps/admin/src/components/ui/skeleton.tsx
apps/admin/src/components/ui/sonner.tsx
apps/admin/src/components/ui/table.tsx
apps/admin/src/components/ui/tabs.tsx
apps/admin/src/components/ui/textarea.tsx
apps/admin/src/hooks
apps/admin/src/hooks/useApiUsage.ts
apps/admin/src/hooks/usePostMutation.ts
apps/admin/src/hooks/usePosts.ts
apps/admin/src/index.css
apps/admin/src/lib
apps/admin/src/lib/api.ts
apps/admin/src/lib/queryClient.ts
apps/admin/src/lib/utils.ts
apps/admin/src/main.tsx
apps/admin/src/pages
apps/admin/src/pages/ApprovedPage.tsx
apps/admin/src/pages/IncidentsPage.tsx
apps/admin/src/pages/QueuePage.tsx
apps/admin/src/pages/RejectedPage.tsx
apps/admin/src/types
apps/admin/src/types/post.types.ts
```

## 3. Full contents of `apps/api/src/modules/workflows/`

### `apps/api/src/modules/workflows/dto/create-workflow-operation.dto.ts`

```ts
import {
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { WorkflowOperationStatus } from '@facebook-automation/shared';
import type { JsonObject } from '../../../database/types/json.types';

export class CreateWorkflowOperationDto {
  @IsString()
  @MaxLength(255)
  operation!: string;

  @IsEnum(WorkflowOperationStatus)
  status!: WorkflowOperationStatus;

  @IsOptional()
  @IsObject()
  inputSnapshot?: JsonObject;

  @IsOptional()
  @IsObject()
  outputSnapshot?: JsonObject;

  @IsOptional()
  @IsObject()
  errorDetails?: JsonObject;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  costUsd?: number;
}
```

### `apps/api/src/modules/workflows/dto/create-workflow-run.dto.ts`

```ts
import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { WorkflowRunStatus } from '@facebook-automation/shared';
import type { JsonObject } from '../../../database/types/json.types';

export class CreateWorkflowRunDto {
  @IsString()
  @MaxLength(255)
  runId!: string;

  @IsString()
  @MaxLength(255)
  workflowName!: string;

  @IsEnum(WorkflowRunStatus)
  status!: WorkflowRunStatus;

  @IsOptional()
  @IsObject()
  context?: JsonObject;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  cancelReason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  resumeToken?: string;
}
```

### `apps/api/src/modules/workflows/dto/update-workflow-run.dto.ts`

```ts
import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { WorkflowRunStatus } from '@facebook-automation/shared';
import type { JsonObject } from '../../../database/types/json.types';

export class UpdateWorkflowRunDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  workflowName?: string;

  @IsOptional()
  @IsEnum(WorkflowRunStatus)
  status?: WorkflowRunStatus;

  @IsOptional()
  @IsObject()
  context?: JsonObject;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  cancelReason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  resumeToken?: string;
}
```

### `apps/api/src/modules/workflows/entities/workflow-operation.entity.ts`

```ts
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { WorkflowOperationStatus } from '@facebook-automation/shared';
import { decimalTransformer } from '../../../database/transformers/decimal.transformer';
import type { JsonObject } from '../../../database/types/json.types';
import { WorkflowRunEntity } from '../../../modules/workflows/entities/workflow-run.entity';

@Entity({ name: 'workflow_operations' })
export class WorkflowOperationEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'workflow_run_id', type: 'int' })
  workflowRunId!: number;

  @ManyToOne(() => WorkflowRunEntity, (run) => run.operations, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workflow_run_id' })
  run!: WorkflowRunEntity;

  @Column({ name: 'operation', type: 'varchar' })
  operation!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: WorkflowOperationStatus,
    enumName: 'workflow_operation_status_enum',
  })
  status!: WorkflowOperationStatus;

  @Column({ name: 'input_snapshot', type: 'jsonb', nullable: true })
  inputSnapshot: JsonObject | null = null;

  @Column({ name: 'output_snapshot', type: 'jsonb', nullable: true })
  outputSnapshot: JsonObject | null = null;

  @Column({ name: 'error_details', type: 'jsonb', nullable: true })
  errorDetails: JsonObject | null = null;

  @Column({
    name: 'cost_usd',
    type: 'decimal',
    precision: 10,
    scale: 6,
    nullable: true,
    transformer: decimalTransformer,
  })
  costUsd: number | null = null;

  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt!: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null = null;
}
```

### `apps/api/src/modules/workflows/entities/workflow-run.entity.ts`

```ts
import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { WorkflowRunStatus } from '@facebook-automation/shared';
import type { JsonObject } from '../../../database/types/json.types';
import { WorkflowOperationEntity } from '../../../modules/workflows/entities/workflow-operation.entity';

@Entity({ name: 'workflow_runs' })
@Index('IDX_workflow_runs_status', ['status'])
export class WorkflowRunEntity {
  @PrimaryGeneratedColumn({ name: 'id' })
  id!: number;

  @Column({ name: 'run_id', type: 'varchar', unique: true })
  runId!: string;

  @Column({ name: 'workflow_name', type: 'varchar' })
  workflowName!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: WorkflowRunStatus,
    enumName: 'workflow_run_status_enum',
  })
  status!: WorkflowRunStatus;

  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt!: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null = null;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null = null;

  @Column({ name: 'cancel_reason', type: 'text', nullable: true })
  cancelReason: string | null = null;

  @Column({ name: 'resume_token', type: 'varchar', nullable: true, unique: true })
  resumeToken: string | null = null;

  @Column({ name: 'context', type: 'jsonb', nullable: true })
  context: JsonObject | null = null;

  @OneToMany(() => WorkflowOperationEntity, (operation) => operation.run)
  operations!: WorkflowOperationEntity[];
}
```

### `apps/api/src/modules/workflows/exceptions/workflow-run-not-found.exception.ts`

```ts
import { NotFoundException } from '@nestjs/common';

export class WorkflowRunNotFoundException extends NotFoundException {
  constructor(runId: string) {
    super(`Workflow run with runId ${runId} was not found`);
  }
}
```

### `apps/api/src/modules/workflows/workflows.controller.ts`

```ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import type { WorkflowOperationEntity } from './entities/workflow-operation.entity';
import { WorkflowsService } from './workflows.service';
import type { WorkflowRunEntity } from './entities/workflow-run.entity';
import { CreateWorkflowOperationDto } from './dto/create-workflow-operation.dto';
import { CreateWorkflowRunDto } from './dto/create-workflow-run.dto';
import { UpdateWorkflowRunDto } from './dto/update-workflow-run.dto';

@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowsService: WorkflowsService) {}

  @Get()
  async listRuns(): Promise<WorkflowRunEntity[]> {
    return this.workflowsService.listRuns();
  }

  @Get(':id')
  async getRunById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<WorkflowRunEntity | null> {
    return this.workflowsService.getRunById(id);
  }

  @Post('runs')
  @UseGuards(ApiKeyGuard)
  @HttpCode(HttpStatus.CREATED)
  async createRun(
    @Body() dto: CreateWorkflowRunDto,
  ): Promise<{ id: number; runId: string }> {
    const run = await this.workflowsService.createRun(dto);

    return { id: run.id, runId: run.runId };
  }

  @Patch('runs/:runId')
  @UseGuards(ApiKeyGuard)
  async updateRun(
    @Param('runId') runId: string,
    @Body() dto: UpdateWorkflowRunDto,
  ): Promise<WorkflowRunEntity> {
    return this.workflowsService.updateRun(runId, dto);
  }

  @Post('runs/:runId/operations')
  @UseGuards(ApiKeyGuard)
  @HttpCode(HttpStatus.CREATED)
  async createOperation(
    @Param('runId') runId: string,
    @Body() dto: CreateWorkflowOperationDto,
  ): Promise<{ id: number }> {
    const operation = await this.workflowsService.createOperation(runId, dto);

    return { id: operation.id };
  }
}
```

### `apps/api/src/modules/workflows/workflows.module.ts`

```ts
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
```

### `apps/api/src/modules/workflows/workflows.repository.ts`

```ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowOperationStatus, WorkflowRunStatus } from '@facebook-automation/shared';
import { WorkflowOperationEntity } from './entities/workflow-operation.entity';
import { WorkflowRunEntity } from './entities/workflow-run.entity';
import type { CreateWorkflowOperationDto } from './dto/create-workflow-operation.dto';
import type { CreateWorkflowRunDto } from './dto/create-workflow-run.dto';
import type { UpdateWorkflowRunDto } from './dto/update-workflow-run.dto';

@Injectable()
export class WorkflowRunsRepository {
  constructor(
    @InjectRepository(WorkflowRunEntity)
    private readonly workflowRunRepository: Repository<WorkflowRunEntity>,
    @InjectRepository(WorkflowOperationEntity)
    private readonly workflowOperationRepository: Repository<WorkflowOperationEntity>,
  ) {}

  async findAll(): Promise<WorkflowRunEntity[]> {
    return this.workflowRunRepository.find({
      order: {
        startedAt: 'DESC',
      },
    });
  }

  async findById(id: number): Promise<WorkflowRunEntity | null> {
    return this.workflowRunRepository.findOne({ where: { id } });
  }

  async findByRunId(runId: string): Promise<WorkflowRunEntity | null> {
    return this.workflowRunRepository.findOne({ where: { runId } });
  }

  async upsertRun(dto: CreateWorkflowRunDto): Promise<WorkflowRunEntity> {
    const existingRun = await this.findByRunId(dto.runId);
    const run = existingRun ?? this.workflowRunRepository.create();
    const now = new Date();

    run.runId = dto.runId;
    run.workflowName = dto.workflowName;
    run.status = dto.status;
    run.context = dto.context ?? run.context ?? null;
    run.cancelReason = dto.cancelReason ?? run.cancelReason ?? null;
    run.resumeToken = dto.resumeToken ?? run.resumeToken ?? null;
    run.startedAt = existingRun?.startedAt ?? now;

    if (dto.status === WorkflowRunStatus.COMPLETED || dto.status === WorkflowRunStatus.FAILED) {
      run.finishedAt = existingRun?.finishedAt ?? now;
    }

    if (dto.status === WorkflowRunStatus.CANCELLED) {
      run.cancelledAt = existingRun?.cancelledAt ?? now;
      run.finishedAt = existingRun?.finishedAt ?? now;
    }

    return this.workflowRunRepository.save(run);
  }

  async saveRun(run: WorkflowRunEntity): Promise<WorkflowRunEntity> {
    return this.workflowRunRepository.save(run);
  }

  async createOperation(
    workflowRunId: number,
    dto: CreateWorkflowOperationDto,
  ): Promise<WorkflowOperationEntity> {
    const now = new Date();
    const operation = this.workflowOperationRepository.create({
      workflowRunId,
      operation: dto.operation,
      status: dto.status,
      inputSnapshot: dto.inputSnapshot ?? null,
      outputSnapshot: dto.outputSnapshot ?? null,
      errorDetails: dto.errorDetails ?? null,
      costUsd: dto.costUsd ?? null,
      startedAt: now,
      finishedAt: this.isTerminalOperationStatus(dto.status) ? now : null,
    });

    return this.workflowOperationRepository.save(operation);
  }

  applyRunPatch(run: WorkflowRunEntity, dto: UpdateWorkflowRunDto): WorkflowRunEntity {
    if (dto.workflowName !== undefined) {
      run.workflowName = dto.workflowName;
    }

    if (dto.status !== undefined) {
      run.status = dto.status;
    }

    if (dto.context !== undefined) {
      run.context = dto.context;
    }

    if (dto.cancelReason !== undefined) {
      run.cancelReason = dto.cancelReason.trim() === '' ? null : dto.cancelReason;
    }

    if (dto.resumeToken !== undefined) {
      run.resumeToken = dto.resumeToken.trim() === '' ? null : dto.resumeToken;
    }

    return run;
  }

  private isTerminalOperationStatus(status: WorkflowOperationStatus): boolean {
    return (
      status === WorkflowOperationStatus.COMPLETED ||
      status === WorkflowOperationStatus.FAILED ||
      status === WorkflowOperationStatus.CANCELLED
    );
  }
}
```

### `apps/api/src/modules/workflows/workflows.service.ts`

```ts
import { Injectable } from '@nestjs/common';
import { WorkflowRunStatus } from '@facebook-automation/shared';
import { WorkflowRunsRepository } from './workflows.repository';
import type { WorkflowOperationEntity } from './entities/workflow-operation.entity';
import type { WorkflowRunEntity } from './entities/workflow-run.entity';
import type { CreateWorkflowOperationDto } from './dto/create-workflow-operation.dto';
import type { CreateWorkflowRunDto } from './dto/create-workflow-run.dto';
import type { UpdateWorkflowRunDto } from './dto/update-workflow-run.dto';
import { WorkflowRunNotFoundException } from './exceptions/workflow-run-not-found.exception';

@Injectable()
export class WorkflowsService {
  constructor(
    private readonly workflowRunsRepository: WorkflowRunsRepository,
  ) {}

  async listRuns(): Promise<WorkflowRunEntity[]> {
    return this.workflowRunsRepository.findAll();
  }

  async getRunById(id: number): Promise<WorkflowRunEntity | null> {
    return this.workflowRunsRepository.findById(id);
  }

  async createRun(dto: CreateWorkflowRunDto): Promise<WorkflowRunEntity> {
    return this.workflowRunsRepository.upsertRun(dto);
  }

  async updateRun(runId: string, dto: UpdateWorkflowRunDto): Promise<WorkflowRunEntity> {
    const run = await this.workflowRunsRepository.findByRunId(runId);

    if (!run) {
      throw new WorkflowRunNotFoundException(runId);
    }

    const shouldIgnoreCompletion =
      dto.status === WorkflowRunStatus.COMPLETED &&
      (run.status === WorkflowRunStatus.FAILED ||
        run.status === WorkflowRunStatus.CANCELLED);

    if (!shouldIgnoreCompletion) {
      this.workflowRunsRepository.applyRunPatch(run, dto);
    }

    if (!shouldIgnoreCompletion && dto.status && this.isTerminalRunStatus(dto.status)) {
      run.finishedAt = new Date();
    }

    if (!shouldIgnoreCompletion && dto.status === WorkflowRunStatus.CANCELLED) {
      run.cancelledAt = new Date();
    }

    return this.workflowRunsRepository.saveRun(run);
  }

  async createOperation(
    runId: string,
    dto: CreateWorkflowOperationDto,
  ): Promise<WorkflowOperationEntity> {
    const run = await this.workflowRunsRepository.findByRunId(runId);

    if (!run) {
      throw new WorkflowRunNotFoundException(runId);
    }

    return this.workflowRunsRepository.createOperation(run.id, dto);
  }

  private isTerminalRunStatus(status: WorkflowRunStatus): boolean {
    return (
      status === WorkflowRunStatus.COMPLETED ||
      status === WorkflowRunStatus.CANCELLED ||
      status === WorkflowRunStatus.FAILED
    );
  }
}
```

## 4. Reference module: `PostsModule`

### `apps/api/src/modules/posts/posts.controller.ts`

```ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CreateRawPostDto } from '@facebook-automation/shared';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { FindPostsResponseDto } from './dto/find-posts-response.dto';
import { PostFiltersDto } from './dto/post-filters.dto';
import { PostStatsDto } from './dto/post-stats.dto';
import { RejectPostDto } from './dto/reject-post.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostImageDto } from './dto/update-post-image.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { UpdatePostScoreDto } from './dto/update-post-score.dto';
import { PostEntity } from './entities/post.entity';
import { PostsService } from './posts.service';

@ApiTags('posts')
@ApiBearerAuth()
@Controller('posts')
@UseGuards(ApiKeyGuard)
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @ApiOperation({ summary: 'List posts for the moderation queue' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated posts list returned successfully',
    type: FindPostsResponseDto,
  })
  async findAll(@Query() filters: PostFiltersDto): Promise<FindPostsResponseDto> {
    return this.postsService.findAll(filters);
  }

  @Post('raw')
  @ApiOperation({ summary: 'Ingest a raw source post into the pipeline' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Post ingested successfully',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Duplicate source URL detected and existing post returned',
  })
  @HttpCode(HttpStatus.CREATED)
  async ingestRawPost(
    @Body() dto: CreateRawPostDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ id: number; isDuplicate: boolean }> {
    const result = await this.postsService.ingestRawPost(dto);
    if (result.isDuplicate) {
      res.status(HttpStatus.OK);
    }
    return result;
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get moderation queue statistics' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Moderation statistics returned successfully',
    type: PostStatsDto,
  })
  async getStats(): Promise<PostStatsDto> {
    return this.postsService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single post by id' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post returned successfully',
    type: PostEntity,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Post was not found',
  })
  async findById(@Param('id', ParseIntPipe) id: number): Promise<PostEntity> {
    return this.postsService.findById(id);
  }

  @Patch(':id/generated')
  @ApiOperation({ summary: 'Store AI-generated text and image prompt for a post' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Generated content updated successfully',
    type: PostEntity,
  })
  async updateGenerated(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGeneratedPostDto,
  ): Promise<PostEntity> {
    return this.postsService.updateGenerated(id, dto);
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve a post for publishing' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post approved successfully',
    type: PostEntity,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Post is not in pending_review status',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Post was not found',
  })
  async approvePost(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PostEntity> {
    return this.postsService.approvePost(id);
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Reject a post from the moderation queue' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post rejected successfully',
    type: PostEntity,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Published posts cannot be rejected',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Post was not found',
  })
  async rejectPost(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectPostDto = new RejectPostDto(),
  ): Promise<PostEntity> {
    return this.postsService.rejectPost(id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit a pending review post' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post updated successfully',
    type: PostEntity,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Post is not in pending_review status',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Post was not found',
  })
  async updatePost(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostDto,
  ): Promise<PostEntity> {
    return this.postsService.updatePost(id, dto);
  }

  @Patch(':id/image')
  @ApiOperation({ summary: 'Attach a generated image URL to a post' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post image updated successfully',
    type: PostEntity,
  })
  async updateImage(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostImageDto,
  ): Promise<PostEntity> {
    return this.postsService.updateImage(id, dto);
  }

  @Patch(':id/score')
  @ApiOperation({ summary: 'Store AI scoring results for a post' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post score updated successfully',
    type: PostEntity,
  })
  async updateScore(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostScoreDto,
  ): Promise<PostEntity> {
    return this.postsService.updateScore(id, dto);
  }

  @Post(':id/upload-image')
  @ApiOperation({ summary: 'Upload a generated image asset for a post' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Image uploaded successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid image payload',
  })
  @HttpCode(HttpStatus.CREATED)
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<{ imageUrl: string }> {
    const contentTypeHeader = req.get('content-type') ?? '';
    const mimeType = contentTypeHeader
      .split(';')[0]
      .trim()
      .toLowerCase();
    const requestBody: unknown = req.body;
    const imageBuffer = Buffer.isBuffer(requestBody)
      ? requestBody
      : Buffer.alloc(0);

    return this.postsService.uploadImage(id, imageBuffer, mimeType);
  }
}
```

### `apps/api/src/modules/posts/posts.service.ts`

```ts
import { Injectable, Logger } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CreateRawPostDto, PostStatus } from '@facebook-automation/shared';
import { resolvePostImagesDirectory } from '../../common/storage/uploads-path';
import type { JsonObject } from '../../database/types/json.types';
import { FindPostsResponseDto } from './dto/find-posts-response.dto';
import { PostsRepository } from './posts.repository';
import { PostStatsDto } from './dto/post-stats.dto';
import { PostFiltersDto } from './dto/post-filters.dto';
import { RejectPostDto } from './dto/reject-post.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostImageDto } from './dto/update-post-image.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { UpdatePostScoreDto } from './dto/update-post-score.dto';
import { InvalidPostImageException } from './exceptions/invalid-post-image.exception';
import { InvalidPostStatusException } from './exceptions/invalid-post-status.exception';
import { PostNotFoundException } from './exceptions/post-not-found.exception';
import type { PostEntity } from './entities/post.entity';

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);

  constructor(private readonly postsRepository: PostsRepository) {}

  async ingestRawPost(
    dto: CreateRawPostDto,
  ): Promise<{ id: number; isDuplicate: boolean }> {
    const existing = await this.postsRepository.findBySourceUrl(dto.sourceUrl);
    if (existing) {
      return { id: existing.id, isDuplicate: true };
    }
    const post = await this.postsRepository.create(dto);
    return { id: post.id, isDuplicate: false };
  }

  async findAll(filters: PostFiltersDto): Promise<FindPostsResponseDto> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const { data, total } = await this.postsRepository.findAll(filters);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateGenerated(
    id: number,
    dto: UpdateGeneratedPostDto,
  ): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    return this.postsRepository.updateGenerated(post, dto);
  }

  async findById(id: number): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    return post;
  }

  async updateImage(id: number, dto: UpdatePostImageDto): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    return this.postsRepository.updateImage(post, dto.imageUrl);
  }

  async updateScore(id: number, dto: UpdatePostScoreDto): Promise<PostEntity> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    post.scorerScore = dto.scorerScore;
    post.scorerRecommendation = dto.scorerRecommendation;
    post.scorerDimensions = dto.scorerDimensions as JsonObject;
    post.scorerReasoning = dto.scorerReasoning;
    post.scorerImprovement = dto.scorerImprovement;
    post.suggestedForGroups = dto.suggestedForGroups;
    post.systemNote = null;
    post.status = PostStatus.PENDING_REVIEW;

    return this.postsRepository.save(post);
  }

  async approvePost(id: number): Promise<PostEntity> {
    const post = await this.findById(id);

    if (post.status !== PostStatus.PENDING_REVIEW) {
      throw new InvalidPostStatusException(
        'Post must be in pending_review status to approve',
      );
    }

    post.status = PostStatus.APPROVED;

    return this.postsRepository.save(post);
  }

  async rejectPost(id: number, dto: RejectPostDto): Promise<PostEntity> {
    const post = await this.findById(id);

    if (post.status === PostStatus.PUBLISHED) {
      throw new InvalidPostStatusException(
        'Published posts cannot be rejected',
      );
    }

    post.status = PostStatus.REJECTED;
    post.systemNote =
      dto.reason && dto.reason.trim() !== '' ? dto.reason.trim() : null;

    return this.postsRepository.save(post);
  }

  async updatePost(id: number, dto: UpdatePostDto): Promise<PostEntity> {
    const post = await this.findById(id);

    if (post.status === PostStatus.PUBLISHED) {
      throw new InvalidPostStatusException(
        `Cannot edit post with status: ${post.status}`,
      );
    }

    if (dto.generatedText !== undefined) {
      post.generatedText = dto.generatedText;
    }

    if (dto.imagePrompt !== undefined) {
      post.imagePrompt = dto.imagePrompt;
    }

    if (dto.scheduledAt !== undefined) {
      post.scheduledAt = new Date(dto.scheduledAt);
    }

    return this.postsRepository.save(post);
  }

  async getStats(): Promise<PostStatsDto> {
    return this.postsRepository.getStats();
  }

  async updatePostAfterPublish(post: PostEntity): Promise<PostEntity> {
    return this.postsRepository.save(post);
  }

  async uploadImage(
    id: number,
    imageBuffer: Buffer,
    mimeType: string,
  ): Promise<{ imageUrl: string }> {
    const post = await this.postsRepository.findById(id);

    if (!post) {
      throw new PostNotFoundException(id);
    }

    if (imageBuffer.length === 0) {
      throw new InvalidPostImageException('Image payload must not be empty');
    }

    const extension = this.resolveImageExtension(mimeType);
    const timestamp = Date.now();
    const fileName = `${post.id}-${timestamp}.${extension}`;
    const imagesDirectory = resolvePostImagesDirectory();
    const filePath = join(imagesDirectory, fileName);
    const imageUrl = `/uploads/images/${fileName}`;

    await mkdir(imagesDirectory, { recursive: true });
    await writeFile(filePath, imageBuffer);

    this.logger.log(`Stored generated image for post ${post.id} at ${imageUrl}`);

    return { imageUrl };
  }

  private resolveImageExtension(mimeType: string): string {
    if (mimeType === 'image/png') {
      return 'png';
    }

    if (mimeType === 'image/jpeg') {
      return 'jpg';
    }

    throw new InvalidPostImageException(
      `Unsupported image content type: ${mimeType || 'unknown'}`,
    );
  }
}
```

### `apps/api/src/modules/posts/posts.repository.ts`

```ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateRawPostDto, PostStatus } from '@facebook-automation/shared';
import { PostEntity, PostSourceName } from './entities/post.entity';
import {
  POST_ORDER_DIRECTIONS,
  POST_ORDER_FIELDS,
  PostFiltersDto,
} from './dto/post-filters.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';

export interface FindPostsResult {
  data: PostEntity[];
  total: number;
}

export interface PostStats {
  pendingReview: number;
  approved: number;
  published: number;
  rejected: number;
  suggestedForGroups: number;
}

@Injectable()
export class PostsRepository {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
  ) {}

  async findBySourceUrl(url: string): Promise<PostEntity | null> {
    return this.postRepository.findOne({ where: { sourceUrl: url } });
  }

  async findById(id: number): Promise<PostEntity | null> {
    return this.postRepository.findOne({ where: { id } });
  }

  async create(dto: CreateRawPostDto): Promise<PostEntity> {
    const post = this.postRepository.create({
      sourceUrl: dto.sourceUrl,
      sourceTitle: dto.sourceTitle,
      sourceName: dto.sourceName as PostSourceName,
      rawContent: dto.rawContent,
      publishedAt: new Date(dto.publishedAt),
      status: PostStatus.DRAFT,
    });
    return this.postRepository.save(post);
  }

  async findAll(filters: PostFiltersDto): Promise<FindPostsResult> {
    const orderByColumnMap: Record<(typeof POST_ORDER_FIELDS)[number], string> = {
      createdAt: 'post.created_at',
      scorerScore: 'post.scorer_score',
      scheduledAt: 'post.scheduled_at',
    };
    const orderDirectionMap: Record<
      (typeof POST_ORDER_DIRECTIONS)[number],
      'ASC' | 'DESC'
    > = {
      ASC: 'ASC',
      DESC: 'DESC',
    };
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const query = this.postRepository
      .createQueryBuilder('post')
      .where('1 = 1')
      .orderBy(
        orderByColumnMap[filters.orderBy ?? 'createdAt'],
        orderDirectionMap[filters.order ?? 'DESC'],
        'NULLS LAST',
      )
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.status) {
      query.andWhere('post.status = :status', { status: filters.status });
    }

    if (filters.sourceName) {
      query.andWhere('post.source_name = :sourceName', {
        sourceName: filters.sourceName,
      });
    }

    if (filters.recommendation) {
      query.andWhere('post.scorer_recommendation = :recommendation', {
        recommendation: filters.recommendation,
      });
    }

    if (filters.suggestedForGroups !== undefined) {
      query.andWhere('post.suggested_for_groups = :suggestedForGroups', {
        suggestedForGroups: filters.suggestedForGroups,
      });
    }

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
    };
  }

  async save(post: PostEntity): Promise<PostEntity> {
    return this.postRepository.save(post);
  }

  async updateGenerated(
    post: PostEntity,
    dto: UpdateGeneratedPostDto,
  ): Promise<PostEntity> {
    const updatedPost = this.postRepository.merge(post, {
      generatedText: dto.generatedText,
      imagePrompt: dto.imagePrompt,
      systemNote: null,
      status: PostStatus.GENERATED,
    });

    return this.postRepository.save(updatedPost);
  }

  async updateImage(post: PostEntity, imageUrl: string): Promise<PostEntity> {
    const updatedPost = this.postRepository.merge(post, {
      imageUrl,
      systemNote: null,
      status: PostStatus.SCORED,
    });

    return this.postRepository.save(updatedPost);
  }

  async getStats(): Promise<PostStats> {
    const rawStats = await this.postRepository
      .createQueryBuilder('post')
      .select(
        "COUNT(*) FILTER (WHERE post.status = 'pending_review')",
        'pendingReview',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE post.status = 'approved')",
        'approved',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE post.status = 'published')",
        'published',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE post.status = 'rejected')",
        'rejected',
      )
      .addSelect(
        "COUNT(*) FILTER (WHERE post.suggested_for_groups = true AND post.status = 'pending_review')",
        'suggestedForGroups',
      )
      .getRawOne<{
        pendingReview: string;
        approved: string;
        published: string;
        rejected: string;
        suggestedForGroups: string;
      }>();

    return {
      pendingReview: Number(rawStats?.pendingReview ?? 0),
      approved: Number(rawStats?.approved ?? 0),
      published: Number(rawStats?.published ?? 0),
      rejected: Number(rawStats?.rejected ?? 0),
      suggestedForGroups: Number(rawStats?.suggestedForGroups ?? 0),
    };
  }
}
```

### Exception files

#### `apps/api/src/modules/posts/exceptions/invalid-post-image.exception.ts`

```ts
import { BadRequestException } from '@nestjs/common';

export class InvalidPostImageException extends BadRequestException {
  constructor(message: string) {
    super(message);
  }
}
```

#### `apps/api/src/modules/posts/exceptions/invalid-post-status.exception.ts`

```ts
import { BadRequestException } from '@nestjs/common';

export class InvalidPostStatusException extends BadRequestException {
  constructor(message: string) {
    super(message);
  }
}
```

#### `apps/api/src/modules/posts/exceptions/post-not-found.exception.ts`

```ts
import { NotFoundException } from '@nestjs/common';

export class PostNotFoundException extends NotFoundException {
  constructor(id: number) {
    super(`Post with id ${id} was not found`);
  }
}
```

## 5. Frontend routing setup

### Router config file: `apps/admin/src/App.tsx`

```tsx
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ApprovedPage } from '@/pages/ApprovedPage';
import { IncidentsPage } from '@/pages/IncidentsPage';
import { QueuePage } from '@/pages/QueuePage';
import { RejectedPage } from '@/pages/RejectedPage';

function NotFoundPage() {
  return <Navigate to="/queue" replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/queue" replace />} />
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/approved" element={<ApprovedPage />} />
          <Route path="/rejected" element={<RejectedPage />} />
          <Route path="/incidents" element={<IncidentsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
```

### Main layout/nav

#### `apps/admin/src/components/layout/AppLayout.tsx`

```tsx
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { StatsBar } from '@/components/posts/StatsBar';
import { usePostStatsQuery } from '@/hooks/usePosts';

const PAGE_TITLES: Record<string, string> = {
  '/queue': 'Queue',
  '/approved': 'Approved',
  '/rejected': 'Rejected',
  '/incidents': 'Incidents',
};

export function AppLayout() {
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'Moderation';
  const { data: stats, isLoading } = usePostStatsQuery();

  return (
    <div className="h-screen bg-muted/20">
      <div className="flex h-full">
        <aside className="w-60 shrink-0 border-r bg-background">
          <Sidebar />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
            <div className="flex h-14 items-center justify-between px-6">
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold text-foreground">
                  {pageTitle}
                </h1>
              </div>
              <StatsBar stats={stats} isLoading={isLoading} />
            </div>
          </header>

          <main className="flex-1">
            <div className="mx-auto max-w-4xl px-6 py-6">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
```

#### `apps/admin/src/components/layout/Sidebar.tsx`

```tsx
import { CheckCircle2Icon, InboxIcon, ShieldAlertIcon, XCircleIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useDailyApiCostsQuery } from '@/hooks/useApiUsage';
import { usePostStatsQuery } from '@/hooks/usePosts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface SidebarProps {
  className?: string;
}

interface SidebarNavItem {
  label: string;
  to: string;
  icon: typeof InboxIcon;
  badge?: number;
}

function formatUsd(amount: number | undefined): string {
  if (amount === undefined) {
    return '--';
  }

  return `$${amount.toFixed(2)}`;
}

export function Sidebar({ className }: SidebarProps) {
  const { data: stats } = usePostStatsQuery();
  const { data: apiCosts } = useDailyApiCostsQuery();

  const navItems: SidebarNavItem[] = [
    {
      label: 'Queue',
      to: '/queue',
      icon: InboxIcon,
      badge: stats?.pendingReview,
    },
    {
      label: 'Approved',
      to: '/approved',
      icon: CheckCircle2Icon,
      badge: stats?.approved,
    },
    {
      label: 'Rejected',
      to: '/rejected',
      icon: XCircleIcon,
      badge: stats?.rejected,
    },
    {
      label: 'Incidents',
      to: '/incidents',
      icon: ShieldAlertIcon,
    },
  ];

  return (
    <div className={cn('flex h-full w-full flex-col bg-background', className)}>
      <div className="p-6">
        <p className="text-sm font-semibold text-foreground">Науковий Фронт</p>
        <p className="mt-1 text-xs text-muted-foreground">Admin</p>
        <Separator className="mt-4" />
      </div>

      <nav className="space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
            >
              {({ isActive }) => (
                <Button
                  variant="ghost"
                  className={cn(
                    'h-9 w-full justify-start px-3 text-sm text-foreground transition-colors duration-150',
                    isActive && 'bg-muted font-medium',
                  )}
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <Badge
                      variant="secondary"
                      className="ml-auto min-w-5 justify-center px-1.5"
                    >
                      {item.badge}
                    </Badge>
                  ) : null}
                </Button>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto p-6">
        <Separator className="mb-4" />
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Today
          </p>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">Published</span>
            <span className="font-medium">{stats?.published ?? '--'} posts</span>
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">API cost</span>
            <span className="font-medium">{formatUsd(apiCosts?.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
```

### Existing React Query hook file: `apps/admin/src/hooks/usePosts.ts`

```ts
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { PaginatedResponse, Post, PostStats, PostsQueryFilters } from '@/types/post.types';

export const postsKeys = {
  all: ['posts'] as const,
  list: (filters: PostsQueryFilters) => ['posts', filters] as const,
  detail: (id: number) => ['posts', 'detail', id] as const,
  stats: ['posts', 'stats'] as const,
};

export function usePostsQuery(filters: PostsQueryFilters) {
  return useQuery({
    queryKey: postsKeys.list(filters),
    queryFn: async () => {
      const response = await api.get<PaginatedResponse<Post>>('/api/posts', {
        params: filters,
      });

      return response.data;
    },
    placeholderData: (previousData) => previousData,
  });
}

export function usePostStatsQuery() {
  return useQuery({
    queryKey: postsKeys.stats,
    queryFn: async () => {
      const response = await api.get<PostStats>('/api/posts/stats');

      return response.data;
    },
    refetchInterval: 30_000,
  });
}

export function usePostQuery(id: number | null) {
  return useQuery({
    queryKey: id === null ? ['posts', 'detail', 'empty'] : postsKeys.detail(id),
    queryFn: async () => {
      if (id === null) {
        throw new Error('Post id is required');
      }

      const response = await api.get<Post>(`/api/posts/${id}`);

      return response.data;
    },
    enabled: id !== null,
  });
}
```

### Existing list + detail-like component pair

- List container: `apps/admin/src/components/posts/PostsQueue.tsx`
- Item/detail card: `apps/admin/src/components/posts/PostCard.tsx`

#### `apps/admin/src/components/posts/PostsQueue.tsx`

```tsx
import { useEffect, useState } from 'react';
import { InboxIcon } from 'lucide-react';
import { usePostsQuery } from '@/hooks/usePosts';
import { PostStatus } from '@/types/post.types';
import type { PostSourceName, PostsQueryFilters } from '@/types/post.types';
import { Card, CardContent } from '@/components/ui/card';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PostCard } from './PostCard';

type QueueTab = 'all' | 'top' | 'groups';
type SortOption = 'newest' | 'highest-score';
type SourceFilter = 'all' | PostSourceName;

interface PostsQueueProps {
  title: string;
  description: string;
  status?: PostStatus;
}

function LoadingCards() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className="border bg-background">
          <CardContent className="space-y-4 py-4">
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-[92%]" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function buildPagination(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, 'ellipsis', totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
}

function getEmptySubtitle(tab: QueueTab, source: SourceFilter, status?: PostStatus): string {
  if (tab === 'groups') {
    return 'No posts currently match the group-sharing filter.';
  }

  if (tab === 'top') {
    return 'No top-rated posts are waiting in this view.';
  }

  if (source !== 'all') {
    return `No ${source} posts match the current filters.`;
  }

  if (status === PostStatus.APPROVED) {
    return 'Approved posts will appear here after moderation.';
  }

  if (status === PostStatus.REJECTED) {
    return 'Rejected posts will appear here after review.';
  }

  return 'New items will appear here once the collectors and scorers finish.';
}

export function PostsQueue({ title, description, status }: PostsQueueProps) {
  const [tab, setTab] = useState<QueueTab>('all');
  const [source, setSource] = useState<SourceFilter>('all');
  const [sort, setSort] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [source, sort, status, tab]);

  const filters: PostsQueryFilters = {
    status,
    sourceName: source === 'all' ? undefined : source,
    recommendation: tab === 'top' ? 'top' : undefined,
    suggestedForGroups: tab === 'groups' ? true : undefined,
    orderBy: sort === 'highest-score' ? 'scorerScore' : 'createdAt',
    order: 'DESC',
    page,
    limit: 20,
  };

  const postsQuery = usePostsQuery(filters);
  const posts = postsQuery.data?.data ?? [];
  const meta = postsQuery.data?.meta;

  const hasPosts = posts.length > 0;
  const totalPages = meta?.totalPages ?? 1;
  const paginationItems = buildPagination(page, totalPages);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <Card className="border bg-background">
        <CardContent className="py-3">
          <div className="flex items-center gap-3">
            <Tabs value={tab} onValueChange={(value) => setTab(value as QueueTab)}>
              <TabsList className="bg-muted p-1">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="top">Top rated</TabsTrigger>
                <TabsTrigger value="groups">For groups</TabsTrigger>
              </TabsList>
            </Tabs>

            <Separator orientation="vertical" className="h-6" />

            <Select
              value={source}
              onValueChange={(value) => setSource(value as SourceFilter)}
            >
              <SelectTrigger className="w-36 bg-background">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                <SelectItem value="arxiv">arXiv</SelectItem>
                <SelectItem value="hackernews">Hacker News</SelectItem>
                <SelectItem value="reddit">Reddit</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={sort}
              onValueChange={(value) => setSort(value as SortOption)}
            >
              <SelectTrigger className="w-40 bg-background">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="highest-score">Highest score</SelectItem>
              </SelectContent>
            </Select>

            <div className="ml-auto text-sm text-muted-foreground">
              {meta?.total ?? 0} posts
            </div>
          </div>
        </CardContent>
      </Card>

      {postsQuery.isLoading ? <LoadingCards /> : null}

      {!postsQuery.isLoading && !hasPosts ? (
        <Card className="border border-dashed bg-background">
          <CardContent className="py-16 text-center">
            <InboxIcon className="mx-auto mb-4 size-12 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No posts to review</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {getEmptySubtitle(tab, source, status)}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {hasPosts ? (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : null}

      {postsQuery.isError ? (
        <Card className="border border-red-200 bg-red-50">
          <CardContent className="py-4 text-sm text-red-800">
            Failed to load posts. Refresh the page and try again.
          </CardContent>
        </Card>
      ) : null}

      {meta && totalPages > 1 ? (
        <div className="mt-6 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  text="Previous"
                  onClick={(event) => {
                    event.preventDefault();
                    setPage((currentPage) => Math.max(1, currentPage - 1));
                  }}
                  className={meta.page <= 1 ? 'pointer-events-none opacity-50' : undefined}
                />
              </PaginationItem>

              {paginationItems.map((item, index) => (
                <PaginationItem key={`${item}-${index}`}>
                  {item === 'ellipsis' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      href="#"
                      isActive={item === meta.page}
                      onClick={(event) => {
                        event.preventDefault();
                        setPage(item);
                      }}
                    >
                      {item}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  text="Next"
                  onClick={(event) => {
                    event.preventDefault();
                    setPage((currentPage) => Math.min(totalPages, currentPage + 1));
                  }}
                  className={
                    meta.page >= totalPages ? 'pointer-events-none opacity-50' : undefined
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      ) : null}
    </div>
  );
}
```

#### `apps/admin/src/components/posts/PostCard.tsx`

```tsx
import { useState } from 'react';
import {
  CheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  LightbulbIcon,
  PencilIcon,
  XIcon,
} from 'lucide-react';
import {
  useApproveMutation,
  usePublishMutation,
  useRejectMutation,
} from '@/hooks/usePostMutation';
import { PostStatus, type Post } from '@/types/post.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { PostEditor } from './PostEditor';
import { RejectDialog } from './RejectDialog';
import { ScoreDisplay } from './ScoreDisplay';

interface PostCardProps {
  post: Post;
}

function getSourceLabel(sourceName: Post['sourceName']): string {
  switch (sourceName) {
    case 'arxiv':
      return 'arXiv';
    case 'hackernews':
      return 'Hacker News';
    case 'reddit':
      return 'Reddit';
    default:
      return sourceName;
  }
}

function getRecommendationVariant(post: Post): 'default' | 'secondary' | 'destructive' {
  if (post.scorerRecommendation === 'top' || (post.scorerScore ?? 0) >= 8.5) {
    return 'default';
  }

  if (post.scorerRecommendation === 'standard') {
    return 'secondary';
  }

  return 'destructive';
}

export function PostCard({ post }: PostCardProps) {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const approveMutation = useApproveMutation();
  const publishMutation = usePublishMutation();
  const rejectMutation = useRejectMutation();

  const isPendingReview = post.status === PostStatus.PENDING_REVIEW;
  const isApproved = post.status === PostStatus.APPROVED;
  const isApprovePending =
    approveMutation.isPending && approveMutation.variables?.id === post.id;
  const isPublishing =
    publishMutation.isPending && publishMutation.variables?.id === post.id;
  const isRejectPending =
    rejectMutation.isPending && rejectMutation.variables?.post.id === post.id;

  async function handleRejectConfirm(reason?: string) {
    await rejectMutation.mutateAsync({ post, reason });
  }

  return (
    <>
      <Card className="border bg-background shadow-sm">
        <CardHeader className="space-y-4 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                {getSourceLabel(post.sourceName)}
              </Badge>

              {post.scorerRecommendation ? (
                <Badge variant={getRecommendationVariant(post)}>
                  {post.scorerRecommendation}
                </Badge>
              ) : null}

              {post.suggestedForGroups ? (
                <Badge variant="secondary">
                  For groups
                </Badge>
              ) : null}
            </div>

            <div className="shrink-0 text-right">
              <p className="text-xs text-muted-foreground">Score</p>
              <p className="text-2xl font-semibold text-foreground">
                {post.scorerScore !== null ? post.scorerScore.toFixed(1) : '--'}
              </p>
            </div>
          </div>

          <p className="truncate text-sm text-muted-foreground" title={post.sourceTitle}>
            {post.sourceTitle}
          </p>
        </CardHeader>

        <CardContent className="space-y-4 px-6 pb-5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {post.generatedText ?? 'Generated copy is not available yet.'}
          </p>

          {post.imageUrl ? (
            (() => {
              const imageFullUrl = post.imageUrl.startsWith('http')
                ? post.imageUrl
                : `${import.meta.env.VITE_API_URL ?? ''}${post.imageUrl}`;
              return (
                <a
                  href={imageFullUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block overflow-hidden rounded-lg"
                >
                  <img
                    src={imageFullUrl}
                    alt={post.sourceTitle}
                    className="max-h-48 w-full rounded-lg object-cover cursor-pointer"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </a>
              );
            })()
          ) : null}

          <Collapsible defaultOpen className="rounded-lg border">
            <CollapsibleTrigger className="flex w-full items-center justify-between px-4 py-3 text-left text-xs text-muted-foreground hover:text-foreground">
              <span>AI Score Details</span>
              <ChevronDownIcon className="size-4" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Separator />
              <div className="space-y-3 px-4 py-4">
                <ScoreDisplay dimensions={post.scorerDimensions} />

                {post.scorerReasoning ? (
                  <p className="text-xs italic text-muted-foreground">
                    <span className="font-medium not-italic text-foreground">AI: </span>
                    {post.scorerReasoning}
                  </p>
                ) : null}

                {post.scorerImprovement ? (
                  <div className="flex items-start gap-2 rounded-md border bg-muted px-3 py-2 text-xs text-muted-foreground">
                    <LightbulbIcon className="mt-0.5 size-3.5 shrink-0" />
                    <span>{post.scorerImprovement}</span>
                  </div>
                ) : null}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>

        <CardFooter className="justify-between gap-4 bg-background px-6 py-3">
          <Button variant="ghost" size="sm" asChild>
            <a
              href={post.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground"
            >
              View source
              <ExternalLinkIcon />
            </a>
          </Button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEditorOpen(true)}>
              <PencilIcon />
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-muted"
              disabled={post.status === PostStatus.PUBLISHED || isRejectPending}
              onClick={() => setIsRejectDialogOpen(true)}
            >
              <XIcon />
              {isRejectPending ? 'Rejecting...' : 'Reject'}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!isPendingReview || isApprovePending}
              title={
                !isPendingReview
                  ? 'Approve is available only for posts in pending_review status.'
                  : undefined
              }
              onClick={() => void approveMutation.mutateAsync(post)}
            >
              <CheckIcon />
              {isApprovePending ? 'Approving...' : 'Approve'}
            </Button>
            {isApproved ? (
              <Button
                type="button"
                size="sm"
                variant="default"
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => void publishMutation.mutateAsync(post)}
                disabled={isPublishing}
              >
                {isPublishing ? 'Publishing...' : 'Publish →'}
              </Button>
            ) : null}
          </div>
        </CardFooter>
      </Card>

      <PostEditor post={post} open={isEditorOpen} onOpenChange={setIsEditorOpen} />
      <RejectDialog
        open={isRejectDialogOpen}
        onOpenChange={setIsRejectDialogOpen}
        onConfirm={(reason) => void handleRejectConfirm(reason)}
      />
    </>
  );
}
```
