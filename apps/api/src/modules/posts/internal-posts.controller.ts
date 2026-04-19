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
import {
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { InternalApiKeyGuard } from '../../common/guards/internal-api-key.guard';
import { CreateInternalPostDto } from './dto/create-internal-post.dto';
import { CreatePostContentVersionDto } from './dto/create-post-content-version.dto';
import { CreatePostImageDto } from './dto/create-post-image.dto';
import { RegeneratePostContentDto } from './dto/regenerate-post-content.dto';
import { UploadGeneratedImageDto } from './dto/upload-generated-image.dto';
import { UpdateInternalPostDto } from './dto/update-internal-post.dto';
import { UpdateActivePostVersionScoreDto } from './dto/update-active-post-version-score.dto';
import { PostContentVersionEntity } from './entities/post-content-version.entity';
import { PostImageEntity } from './entities/post-image.entity';
import { PostImagesService } from './post-images.service';
import { PostVersionsService } from './post-versions.service';
import { PostsService } from './posts.service';
import { PostEntity } from './entities/post.entity';

@ApiTags('internal-posts')
@ApiHeader({
  name: 'x-internal-key',
  required: true,
  description: 'Internal API key',
})
@Controller('internal/posts')
@UseGuards(InternalApiKeyGuard)
export class InternalPostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly postVersionsService: PostVersionsService,
    private readonly postImagesService: PostImagesService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Create a draft post from an approved topic suggestion',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Draft post created from suggestion',
    type: PostEntity,
  })
  async createFromSuggestion(
    @Body() dto: CreateInternalPostDto,
  ): Promise<PostEntity> {
    return this.postsService.createFromSuggestion(dto);
  }

  @Get(':id/active-version')
  @ApiOperation({ summary: 'Get the active content version for a post' })
  @ApiResponse({
    status: HttpStatus.OK,
    type: PostContentVersionEntity,
  })
  async getActiveVersion(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PostContentVersionEntity> {
    return this.postVersionsService.findActiveOrThrow(id);
  }

  @Post(':id/versions')
  @ApiOperation({ summary: 'Create a post content version and activate it' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Post content version created successfully',
    type: PostContentVersionEntity,
  })
  async createVersion(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreatePostContentVersionDto,
  ): Promise<PostContentVersionEntity> {
    return this.postVersionsService.create(id, dto);
  }

  @Post(':id/images')
  @ApiOperation({ summary: 'Create a post image and activate it' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Post image created successfully',
    type: PostImageEntity,
  })
  async createImage(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreatePostImageDto,
  ): Promise<PostImageEntity> {
    return this.postImagesService.create(id, dto);
  }

  @Post(':id/images/generated')
  @ApiOperation({
    summary: 'Upload a generated image from base64 and activate it',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Generated post image uploaded successfully',
    type: PostImageEntity,
  })
  async uploadGeneratedImage(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UploadGeneratedImageDto,
  ): Promise<PostImageEntity> {
    return this.postsService.uploadGeneratedImage(id, dto);
  }

  @Patch(':id/versions/active/score')
  @ApiOperation({ summary: 'Update score fields on the active post version' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Active post version score updated successfully',
    type: PostContentVersionEntity,
  })
  async updateActiveVersionScore(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateActivePostVersionScoreDto,
  ): Promise<PostContentVersionEntity> {
    return this.postVersionsService.updateActiveScore(id, dto);
  }

  @Post(':id/regenerate')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary:
      'Trigger n8n text improvement or image regeneration for a post',
  })
  @ApiResponse({
    status: HttpStatus.ACCEPTED,
    description: 'Regeneration webhook triggered successfully',
  })
  async regeneratePost(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegeneratePostContentDto,
  ): Promise<void> {
    await this.postsService.triggerRegeneration(id, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update internal post fields such as status or researched sources',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Post updated successfully',
    type: Object,
  })
  async updateInternalPost(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInternalPostDto,
  ): Promise<PostEntity> {
    return this.postsService.updateInternalPost(id, dto);
  }
}
