import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CreateRawPostDto } from '@facebook-automation/shared';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { PostsService } from './posts.service';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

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
}
