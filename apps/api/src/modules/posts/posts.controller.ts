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
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CreateRawPostDto } from '@facebook-automation/shared';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { PostFiltersDto } from './dto/post-filters.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostStatusDto } from './dto/update-post-status.dto';
import type { PostEntity } from './entities/post.entity';
import { PostsService } from './posts.service';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @UseGuards(ApiKeyGuard)
  async findAll(@Query() filters: PostFiltersDto): Promise<PostEntity[]> {
    return this.postsService.findAll(filters);
  }

  @Post('raw')
  @UseGuards(ApiKeyGuard)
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

  @Patch(':id/generated')
  @UseGuards(ApiKeyGuard)
  async updateGenerated(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGeneratedPostDto,
  ): Promise<PostEntity> {
    return this.postsService.updateGenerated(id, dto);
  }

  @Patch(':id')
  @UseGuards(ApiKeyGuard)
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostStatusDto,
  ): Promise<PostEntity> {
    return this.postsService.updateStatus(id, dto);
  }
}
