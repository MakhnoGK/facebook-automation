import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CreateRawPostDto } from '@facebook-automation/shared';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { CreateManualPostDto } from './dto/create-manual-post.dto';
import { FindPostsResponseDto } from './dto/find-posts-response.dto';
import { PostFiltersDto } from './dto/post-filters.dto';
import { PostStatsDto } from './dto/post-stats.dto';
import { RejectPostDto } from './dto/reject-post.dto';
import { UpdateGeneratedPostDto } from './dto/update-generated-post.dto';
import { UpdatePostImageDto } from './dto/update-post-image.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { UpdatePostScoreDto } from './dto/update-post-score.dto';
import { PostContentVersionEntity } from './entities/post-content-version.entity';
import { PostImageEntity } from './entities/post-image.entity';
import { PostEntity } from './entities/post.entity';
import { PostImagesService } from './post-images.service';
import { PostVersionsService } from './post-versions.service';
import { PostsService } from './posts.service';

interface UploadedImageFile {
  buffer: Buffer;
  mimetype: string;
}

@ApiTags('posts')
@ApiBearerAuth()
@Controller('posts')
@UseGuards(ApiKeyGuard)
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly postVersionsService: PostVersionsService,
    private readonly postImagesService: PostImagesService,
  ) {}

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

  @Post('manual')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a semi-manual draft post and trigger assisted generation',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Manual-assisted post created and queued for generation',
    type: PostEntity,
  })
  async createManualPost(
    @Body() dto: CreateManualPostDto,
  ): Promise<PostEntity> {
    return this.postsService.createManualPost(dto);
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

  @Get(':id/versions')
  @ApiOperation({ summary: 'List all content versions for a post' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post content versions returned successfully',
    type: PostContentVersionEntity,
    isArray: true,
  })
  async findVersions(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PostContentVersionEntity[]> {
    return this.postVersionsService.findAll(id);
  }

  @Patch(':id/versions/:versionId/activate')
  @ApiOperation({ summary: 'Activate a post content version' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post content version activated successfully',
    type: PostContentVersionEntity,
  })
  async activateVersion(
    @Param('id', ParseIntPipe) id: number,
    @Param('versionId', new ParseUUIDPipe()) versionId: string,
  ): Promise<PostContentVersionEntity> {
    return this.postVersionsService.activate(id, versionId);
  }

  @Get(':id/images')
  @ApiOperation({ summary: 'List all images for a post' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post images returned successfully',
    type: PostImageEntity,
    isArray: true,
  })
  async findImages(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PostImageEntity[]> {
    return this.postImagesService.findAll(id);
  }

  @Patch(':id/images/:imageId/activate')
  @ApiOperation({ summary: 'Activate a post image' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post image activated successfully',
    type: PostImageEntity,
  })
  async activateImage(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', new ParseUUIDPipe()) imageId: string,
  ): Promise<PostImageEntity> {
    return this.postImagesService.activate(id, imageId);
  }

  @Delete(':id/images/:imageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a non-active post image' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Post image deleted successfully',
  })
  async deleteImage(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', new ParseUUIDPipe()) imageId: string,
  ): Promise<void> {
    await this.postImagesService.delete(id, imageId);
  }

  @Post(':id/images/upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Upload and activate an image asset for a post' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Image uploaded and activated successfully',
    type: PostImageEntity,
  })
  async uploadManagedImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: UploadedImageFile | undefined,
  ): Promise<PostImageEntity> {
    const imageBuffer = file?.buffer ?? Buffer.alloc(0);
    const mimeType = file?.mimetype ?? '';
    const uploadResult = await this.postsService.uploadImage(
      id,
      imageBuffer,
      mimeType,
    );

    return this.postImagesService.createUploadedImage(
      id,
      uploadResult.imageUrl,
      uploadResult.storagePath,
    );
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
    const uploadResult = await this.postsService.uploadImage(
      id,
      imageBuffer,
      mimeType,
    );

    return { imageUrl: uploadResult.imageUrl };
  }
}
