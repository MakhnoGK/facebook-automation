import { ConflictException, NotFoundException } from '@nestjs/common';
import { TopicCategoriesService } from './topic-categories.service';
import type { CreateTopicCategoryDto } from './dto/create-topic-category.dto';
import type { ListTopicCategoriesDto } from './dto/list-topic-categories.dto';
import type { UpdateTopicCategoryDto } from './dto/update-topic-category.dto';
import type { TopicCategoriesRepository } from './topic-categories.repository';
import type { TopicCategory } from './entities/topic-category.entity';

type TopicCategoriesRepositoryMock = {
  create: jest.Mock<TopicCategory, [Partial<TopicCategory>]>;
  save: jest.Mock<Promise<TopicCategory>, [TopicCategory]>;
  findAll: jest.Mock<Promise<TopicCategory[]>, [ListTopicCategoriesDto]>;
  findById: jest.Mock<Promise<TopicCategory | null>, [string, boolean?]>;
  findBySlug: jest.Mock<Promise<TopicCategory | null>, [string, boolean?]>;
};

const buildTopicCategory = (
  overrides: Partial<TopicCategory> = {},
): TopicCategory => ({
  id: 'cf0dca96-9b93-4735-b68c-dd0e4ce58567',
  slug: 'physics',
  nameUk: 'Фізика',
  description: 'Опис',
  promptHints: 'Підказки',
  enabled: true,
  suggestionsPerRun: 4,
  createdAt: new Date('2026-04-19T08:00:00.000Z'),
  updatedAt: new Date('2026-04-19T08:00:00.000Z'),
  deletedAt: null,
  suggestions: [],
  ...overrides,
});

describe('TopicCategoriesService', () => {
  let service: TopicCategoriesService;
  let repository: TopicCategoriesRepositoryMock;

  beforeEach(() => {
    repository = {
      create: jest.fn<TopicCategory, [Partial<TopicCategory>]>(),
      save: jest.fn<Promise<TopicCategory>, [TopicCategory]>(),
      findAll: jest.fn<Promise<TopicCategory[]>, [ListTopicCategoriesDto]>(),
      findById: jest.fn<Promise<TopicCategory | null>, [string, boolean?]>(),
      findBySlug: jest.fn<Promise<TopicCategory | null>, [string, boolean?]>(),
    };

    service = new TopicCategoriesService(
      repository as unknown as TopicCategoriesRepository,
    );
  });

  it('creates a topic category successfully', async () => {
    const createdCategory = buildTopicCategory();

    repository.findBySlug.mockResolvedValueOnce(null);
    repository.create.mockReturnValueOnce(createdCategory);
    repository.save.mockResolvedValueOnce(createdCategory);

    const createDto: CreateTopicCategoryDto = {
      slug: 'physics',
      nameUk: 'Фізика',
      description: 'Опис',
      promptHints: 'Підказки',
      enabled: true,
      suggestionsPerRun: 4,
    };

    const result = await service.create(createDto);

    expect(repository.findBySlug).toHaveBeenCalledWith('physics', true);
    expect(repository.create).toHaveBeenCalledWith({
      slug: 'physics',
      nameUk: 'Фізика',
      description: 'Опис',
      promptHints: 'Підказки',
      enabled: true,
      suggestionsPerRun: 4,
    });
    expect(result).toBe(createdCategory);
  });

  it('throws ConflictException when creating a duplicate slug', async () => {
    repository.findBySlug.mockResolvedValueOnce(buildTopicCategory());

    await expect(
      service.create({
        slug: 'physics',
        nameUk: 'Фізика',
      } satisfies CreateTopicCategoryDto),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('finds all categories with enabled filter', async () => {
    const categories = [buildTopicCategory()];

    repository.findAll.mockResolvedValueOnce(categories);

    const result = await service.findAll({ enabled: true });

    expect(repository.findAll).toHaveBeenCalledWith({ enabled: true });
    expect(result).toEqual(categories);
  });

  it('finds all categories with includeDeleted filter', async () => {
    const deletedCategory = buildTopicCategory({
      deletedAt: new Date('2026-04-19T09:00:00.000Z'),
    });

    repository.findAll.mockResolvedValueOnce([deletedCategory]);

    const result = await service.findAll({ includeDeleted: true });

    expect(repository.findAll).toHaveBeenCalledWith({ includeDeleted: true });
    expect(result).toEqual([deletedCategory]);
  });

  it('returns a category by id', async () => {
    const category = buildTopicCategory();

    repository.findById.mockResolvedValueOnce(category);

    await expect(service.findOne(category.id)).resolves.toBe(category);
  });

  it('throws NotFoundException when category id is missing', async () => {
    repository.findById.mockResolvedValueOnce(null);

    await expect(
      service.findOne('13fc2630-cf44-4e68-a7d1-99be5f4c1f1b'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns a category by slug', async () => {
    const category = buildTopicCategory();

    repository.findBySlug.mockResolvedValueOnce(category);

    await expect(service.findBySlug(category.slug)).resolves.toBe(category);
  });

  it('throws NotFoundException when category slug is missing', async () => {
    repository.findBySlug.mockResolvedValueOnce(null);

    await expect(service.findBySlug('missing-slug')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates a topic category successfully', async () => {
    const category = buildTopicCategory();
    const updatedCategory = buildTopicCategory({
      nameUk: 'Астрофізика',
      suggestionsPerRun: 6,
    });

    repository.findById.mockResolvedValueOnce(category);
    repository.save.mockResolvedValueOnce(updatedCategory);

    const updateDto: UpdateTopicCategoryDto = {
      nameUk: 'Астрофізика',
      suggestionsPerRun: 6,
    };

    const result = await service.update(category.id, updateDto);

    expect(repository.save).toHaveBeenCalledWith({
      ...category,
      nameUk: 'Астрофізика',
      suggestionsPerRun: 6,
    });
    expect(result).toBe(updatedCategory);
  });

  it('throws NotFoundException when updating a missing category', async () => {
    repository.findById.mockResolvedValueOnce(null);

    await expect(
      service.update('13fc2630-cf44-4e68-a7d1-99be5f4c1f1b', {
        nameUk: 'Астрофізика',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('sets deletedAt during soft delete', async () => {
    const category = buildTopicCategory();

    repository.findById.mockResolvedValueOnce(category);
    repository.save.mockImplementationOnce(
      (savedCategory: TopicCategory) => Promise.resolve(savedCategory),
    );

    await service.softDelete(category.id);

    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.save.mock.calls[0]?.[0].deletedAt).toBeInstanceOf(Date);
  });

  it('restores a soft-deleted category', async () => {
    const category = buildTopicCategory({
      deletedAt: new Date('2026-04-19T09:00:00.000Z'),
    });
    const restoredCategory = buildTopicCategory({
      deletedAt: null,
    });

    repository.findById.mockResolvedValueOnce(category);
    repository.save.mockResolvedValueOnce(restoredCategory);

    const result = await service.restore(category.id);

    expect(repository.findById).toHaveBeenCalledWith(category.id, true);
    expect(repository.save).toHaveBeenCalledWith({
      ...category,
      deletedAt: null,
    });
    expect(result).toBe(restoredCategory);
  });
});
