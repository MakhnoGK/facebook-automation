import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { CreateTopicCategoryDto } from './dto/create-topic-category.dto';
import { ListTopicCategoriesDto } from './dto/list-topic-categories.dto';
import { UpdateTopicCategoryDto } from './dto/update-topic-category.dto';
import { TopicCategory } from './entities/topic-category.entity';
import { TopicCategoriesService } from './topic-categories.service';

@ApiTags('topic-categories')
@ApiBearerAuth()
@Controller('topic-categories')
@UseGuards(ApiKeyGuard)
export class TopicCategoriesController {
  constructor(
    private readonly topicCategoriesService: TopicCategoriesService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a topic category' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Topic category created successfully',
    type: TopicCategory,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Topic category slug already exists',
  })
  async create(
    @Body() dto: CreateTopicCategoryDto,
  ): Promise<TopicCategory> {
    return this.topicCategoriesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List topic categories' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic categories returned successfully',
    type: TopicCategory,
    isArray: true,
  })
  async findAll(
    @Query() filters: ListTopicCategoriesDto,
  ): Promise<TopicCategory[]> {
    return this.topicCategoriesService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a topic category by id' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic category returned successfully',
    type: TopicCategory,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Topic category was not found',
  })
  async findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<TopicCategory> {
    return this.topicCategoriesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a topic category' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic category updated successfully',
    type: TopicCategory,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Topic category was not found',
  })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateTopicCategoryDto,
  ): Promise<TopicCategory> {
    return this.topicCategoriesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a topic category' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Topic category soft-deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Topic category was not found',
  })
  async softDelete(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    await this.topicCategoriesService.softDelete(id);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore a soft-deleted topic category' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Topic category restored successfully',
    type: TopicCategory,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Topic category was not found',
  })
  async restore(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<TopicCategory> {
    return this.topicCategoriesService.restore(id);
  }
}
