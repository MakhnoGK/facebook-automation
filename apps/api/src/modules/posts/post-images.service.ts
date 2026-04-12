import { Injectable } from '@nestjs/common';
import { PostStatus } from '@facebook-automation/shared';
import { DataSource } from 'typeorm';
import { CreatePostImageDto } from './dto/create-post-image.dto';
import { PostImageEntity, PostImageSource } from './entities/post-image.entity';
import { ActivePostImageDeleteException } from './exceptions/active-post-image-delete.exception';
import { PostImageNotFoundException } from './exceptions/post-image-not-found.exception';
import { PostNotFoundException } from './exceptions/post-not-found.exception';
import { PostImagesRepository } from './post-images.repository';
import { PostsRepository } from './posts.repository';

@Injectable()
export class PostImagesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly postsRepository: PostsRepository,
    private readonly postImagesRepository: PostImagesRepository,
  ) {}

  async create(postId: number, dto: CreatePostImageDto): Promise<PostImageEntity> {
    await this.ensurePostExists(postId);

    return this.dataSource.transaction(async (manager) => {
      const imagesRepository = manager.getRepository(PostImageEntity);

      await imagesRepository.update({ postId }, { isActive: false });

      const image = imagesRepository.create({
        postId,
        url: dto.url,
        storagePath: dto.storagePath ?? null,
        promptUsed: dto.promptUsed ?? null,
        source: dto.source,
        isActive: true,
      });

      const savedImage = await imagesRepository.save(image);

      if (dto.source === PostImageSource.GENERATED) {
        await manager.query(
          `UPDATE "posts"
           SET "status" = $1,
               "system_note" = NULL,
               "updated_at" = NOW()
           WHERE "id" = $2
             AND "status" = $3`,
          [PostStatus.SCORED, postId, PostStatus.GENERATED],
        );
      }

      return savedImage;
    });
  }

  async activate(postId: number, imageId: string): Promise<PostImageEntity> {
    await this.ensurePostExists(postId);

    return this.dataSource.transaction(async (manager) => {
      const imagesRepository = manager.getRepository(PostImageEntity);
      const image = await imagesRepository.findOne({
        where: { id: imageId, postId },
      });

      if (!image) {
        throw new PostImageNotFoundException(postId, imageId);
      }

      await imagesRepository.update({ postId }, { isActive: false });
      image.isActive = true;

      return imagesRepository.save(image);
    });
  }

  async findAll(postId: number): Promise<PostImageEntity[]> {
    await this.ensurePostExists(postId);
    const images = await this.postImagesRepository.findAllByPostId(postId);

    if (images.length > 0) {
      return images;
    }

    const legacyImage = await this.ensureLegacyImage(postId);

    if (!legacyImage) {
      return [];
    }

    return this.postImagesRepository.findAllByPostId(postId);
  }

  async findActive(postId: number): Promise<PostImageEntity | null> {
    await this.ensurePostExists(postId);
    const activeImage = await this.postImagesRepository.findActiveByPostId(postId);

    if (activeImage) {
      return activeImage;
    }

    return this.ensureLegacyImage(postId);
  }

  async delete(postId: number, imageId: string): Promise<void> {
    await this.ensurePostExists(postId);

    await this.dataSource.transaction(async (manager) => {
      const imagesRepository = manager.getRepository(PostImageEntity);
      const image = await imagesRepository.findOne({
        where: { id: imageId, postId },
      });

      if (!image) {
        throw new PostImageNotFoundException(postId, imageId);
      }

      if (image.isActive) {
        throw new ActivePostImageDeleteException(postId, imageId);
      }

      await imagesRepository.delete({ id: imageId, postId });
    });
  }

  async createGeneratedImage(
    postId: number,
    url: string,
    promptUsed: string | null,
    storagePath?: string,
  ): Promise<PostImageEntity> {
    const dto: CreatePostImageDto = {
      url,
      source: PostImageSource.GENERATED,
    };

    if (storagePath !== undefined) {
      dto.storagePath = storagePath;
    }

    if (promptUsed !== null) {
      dto.promptUsed = promptUsed;
    }

    return this.create(postId, dto);
  }

  async createUploadedImage(
    postId: number,
    url: string,
    storagePath?: string,
  ): Promise<PostImageEntity> {
    const dto: CreatePostImageDto = {
      url,
      source: PostImageSource.UPLOADED,
    };

    if (storagePath !== undefined) {
      dto.storagePath = storagePath;
    }

    return this.create(postId, dto);
  }

  private async ensurePostExists(postId: number): Promise<void> {
    const post = await this.postsRepository.findById(postId);

    if (!post) {
      throw new PostNotFoundException(postId);
    }
  }

  private async ensureLegacyImage(postId: number): Promise<PostImageEntity | null> {
    const post = await this.postsRepository.findById(postId);

    if (!post) {
      throw new PostNotFoundException(postId);
    }

    const hasLegacyImage =
      typeof post.imageUrl === 'string' && post.imageUrl.trim() !== '';

    if (!hasLegacyImage) {
      return null;
    }

    return this.dataSource.transaction(async (manager) => {
      const imagesRepository = manager.getRepository(PostImageEntity);
      const existingActive = await imagesRepository.findOne({
        where: { postId, isActive: true },
      });

      if (existingActive) {
        return existingActive;
      }

      const image = imagesRepository.create({
        postId,
        url: post.imageUrl?.trim() ?? '',
        storagePath: null,
        promptUsed: post.imagePrompt ?? null,
        source: PostImageSource.GENERATED,
        isActive: true,
        createdAt: post.updatedAt ?? post.createdAt,
      });

      return imagesRepository.save(image);
    });
  }
}
