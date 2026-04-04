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
import type { Request, Response } from 'express';
import { CreateRawPostDto } from '@facebook-automation/shared';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { PostFiltersDto } from './dto/post-filters.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostImageDto } from './dto/update-post-image.dto';
import { UpdatePostScoreDto } from './dto/update-post-score.dto';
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

  @Patch(':id/image')
  @UseGuards(ApiKeyGuard)
  async updateImage(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostImageDto,
  ): Promise<PostEntity> {
    return this.postsService.updateImage(id, dto);
  }

  @Patch(':id/score')
  @UseGuards(ApiKeyGuard)
  async updateScore(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePostScoreDto,
  ): Promise<PostEntity> {
    return this.postsService.updateScore(id, dto);
  }

  @Post(':id/upload-image')
  @UseGuards(ApiKeyGuard)
  @HttpCode(HttpStatus.CREATED)
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<{ imageUrl: string }> {
    const contentTypeHeader = req.headers['content-type'];
    const mimeType = (
      Array.isArray(contentTypeHeader)
        ? contentTypeHeader[0] ?? ''
        : contentTypeHeader ?? ''
    )
      .split(';')[0]
      .trim()
      .toLowerCase();
    const imageBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

    return this.postsService.uploadImage(id, imageBuffer, mimeType);
  }
}
