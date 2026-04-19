import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import { InternalApiKeyGuard } from '../../common/guards/internal-api-key.guard';
import { JobsModule } from '../jobs/jobs.module';
import { PostContentVersionEntity } from './entities/post-content-version.entity';
import { PostImageEntity } from './entities/post-image.entity';
import { PostEntity } from './entities/post.entity';
import { InternalPostsController } from './internal-posts.controller';
import { PostContentVersionsRepository } from './post-content-versions.repository';
import { PostImagesRepository } from './post-images.repository';
import { PostImagesService } from './post-images.service';
import { PostVersionsService } from './post-versions.service';
import { PostsController } from './posts.controller';
import { PostsRepository } from './posts.repository';
import { PostsService } from './posts.service';

@Module({
  imports: [
    forwardRef(() => JobsModule),
    TypeOrmModule.forFeature([
      PostEntity,
      PostContentVersionEntity,
      PostImageEntity,
    ]),
  ],
  controllers: [PostsController, InternalPostsController],
  providers: [
    PostsService,
    PostsRepository,
    PostVersionsService,
    PostImagesService,
    PostContentVersionsRepository,
    PostImagesRepository,
    ApiKeyGuard,
    InternalApiKeyGuard,
  ],
  exports: [
    PostsService,
    PostsRepository,
    PostVersionsService,
    PostImagesService,
    PostContentVersionsRepository,
    PostImagesRepository,
  ],
})
export class PostsModule {}
