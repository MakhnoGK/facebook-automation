import type { ConfigService } from '@nestjs/config';
import { PostStatus } from '@facebook-automation/shared';
import type { AppConfig } from '../../config/app.config';
import { PostsService } from './posts.service';
import { PostContentVersionCreatedBy } from './entities/post-content-version.entity';
import { PostEntity, PostSourceName } from './entities/post.entity';
import type { PostImageEntity } from './entities/post-image.entity';
import type { PostContentVersionEntity } from './entities/post-content-version.entity';
import type { PostsRepository } from './posts.repository';
import type { PostVersionsService } from './post-versions.service';
import type { PostImagesService } from './post-images.service';

type PostsRepositoryMock = {
  findById: jest.Mock<Promise<PostEntity | null>, [number]>;
  save: jest.Mock<Promise<PostEntity>, [PostEntity]>;
};

type PostVersionsServiceMock = {
  findActive: jest.Mock<Promise<PostContentVersionEntity | null>, [number]>;
  create: jest.Mock<Promise<PostContentVersionEntity>, [number, Record<string, unknown>]>;
};

type PostImagesServiceMock = {
  findActive: jest.Mock<Promise<PostImageEntity | null>, [number]>;
};

type AppConfigServiceMock = {
  get: jest.Mock<unknown, [string, { infer: true }]>;
};

const buildPost = (overrides: Partial<PostEntity> = {}): PostEntity =>
  Object.assign(new PostEntity(), {
    id: 42,
    sourceUrl: 'https://example.com/post',
    sourceTitle: 'Example post',
    sourceName: PostSourceName.MANUAL,
    rawContent: 'Original raw content',
    generatedText: 'Current active text',
    imagePrompt: 'Current image prompt',
    status: PostStatus.PENDING_REVIEW,
    createdAt: new Date('2026-04-19T08:00:00.000Z'),
    updatedAt: new Date('2026-04-19T08:00:00.000Z'),
    ...overrides,
  });

const buildVersion = (
  overrides: Partial<PostContentVersionEntity> = {},
): PostContentVersionEntity =>
  Object.assign({} as PostContentVersionEntity, {
    id: '95a68c66-d7f9-4850-b5d4-6eb2bc5af8ce',
    postId: 42,
    textContent: 'Current active text',
    imagePrompt: 'Current image prompt',
    score: {
      value: 8.4,
      recommendation: 'top',
    },
    scorerSuggestions: 'Keep the hook concise',
    createdBy: PostContentVersionCreatedBy.AUTOMATED,
    isActive: true,
    createdAt: new Date('2026-04-19T08:00:00.000Z'),
    ...overrides,
  });

describe('PostsService', () => {
  let service: PostsService;
  let postsRepository: PostsRepositoryMock;
  let postVersionsService: PostVersionsServiceMock;
  let postImagesService: PostImagesServiceMock;
  let configService: AppConfigServiceMock;

  beforeEach(() => {
    postsRepository = {
      findById: jest.fn(),
      save: jest.fn(),
    };
    postVersionsService = {
      findActive: jest.fn(),
      create: jest.fn(),
    };
    postImagesService = {
      findActive: jest.fn(),
    };
    configService = {
      get: jest.fn(),
    };

    service = new PostsService(
      postsRepository as unknown as PostsRepository,
      postVersionsService as unknown as PostVersionsService,
      postImagesService as unknown as PostImagesService,
      configService as unknown as ConfigService<{ app: AppConfig }, true>,
    );
  });

  it('creates a new manual active version when post text is edited', async () => {
    const post = buildPost();
    const activeVersion = buildVersion();
    const savedVersion = buildVersion({
      id: 'aa5d2ce0-dd85-4a7b-a2fe-65c66fcf1533',
      textContent: 'Edited active text',
      createdBy: PostContentVersionCreatedBy.MANUAL_REGENERATION,
    });

    postsRepository.findById.mockResolvedValueOnce(post);
    postVersionsService.findActive
      .mockResolvedValueOnce(activeVersion)
      .mockResolvedValueOnce(savedVersion);
    postVersionsService.create.mockResolvedValueOnce(savedVersion);
    postImagesService.findActive.mockResolvedValueOnce(null);

    const result = await service.updatePost(post.id, {
      generatedText: 'Edited active text',
    });

    expect(postVersionsService.create).toHaveBeenCalledWith(post.id, {
      textContent: 'Edited active text',
      imagePrompt: 'Current image prompt',
      score: activeVersion.score,
      scorerSuggestions: 'Keep the hook concise',
      createdBy: PostContentVersionCreatedBy.MANUAL_REGENERATION,
    });
    expect(postsRepository.save).not.toHaveBeenCalled();
    expect(result.generatedText).toBe('Edited active text');
    expect(result.scorerImprovement).toBe('Keep the hook concise');
  });

  it('updates scheduling without creating a new content version', async () => {
    const post = buildPost();
    const savedPost = buildPost({
      scheduledAt: new Date('2026-04-20T10:30:00.000Z'),
    });

    postsRepository.findById.mockResolvedValueOnce(post);
    postsRepository.save.mockResolvedValueOnce(savedPost);
    postVersionsService.findActive.mockResolvedValueOnce(null);
    postImagesService.findActive.mockResolvedValueOnce(null);

    const result = await service.updatePost(post.id, {
      scheduledAt: '2026-04-20T10:30:00.000Z',
    });

    expect(postVersionsService.create).not.toHaveBeenCalled();
    expect(postsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        id: post.id,
        scheduledAt: new Date('2026-04-20T10:30:00.000Z'),
      }),
    );
    expect(result.scheduledAt?.toISOString()).toBe('2026-04-20T10:30:00.000Z');
  });
});
