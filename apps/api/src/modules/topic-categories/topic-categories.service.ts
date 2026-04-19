import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTopicCategoryDto } from './dto/create-topic-category.dto';
import { ListTopicCategoriesDto } from './dto/list-topic-categories.dto';
import { UpdateTopicCategoryDto } from './dto/update-topic-category.dto';
import { TopicCategory } from './entities/topic-category.entity';
import { TopicCategoriesRepository } from './topic-categories.repository';

@Injectable()
export class TopicCategoriesService {
  constructor(
    private readonly topicCategoriesRepository: TopicCategoriesRepository,
  ) {}

  async create(dto: CreateTopicCategoryDto): Promise<TopicCategory> {
    const existingCategory = await this.topicCategoriesRepository.findBySlug(
      dto.slug,
      true,
    );

    if (existingCategory) {
      throw new ConflictException(
        `Topic category with slug "${dto.slug}" already exists`,
      );
    }

    const topicCategory = this.topicCategoriesRepository.create({
      slug: dto.slug,
      nameUk: dto.nameUk,
      description: dto.description ?? null,
      promptHints: dto.promptHints ?? null,
      enabled: dto.enabled ?? true,
      suggestionsPerRun: dto.suggestionsPerRun ?? 4,
    });

    return this.topicCategoriesRepository.save(topicCategory);
  }

  async findAll(filters: ListTopicCategoriesDto): Promise<TopicCategory[]> {
    return this.topicCategoriesRepository.findAll(filters);
  }

  async findOne(id: string): Promise<TopicCategory> {
    const topicCategory = await this.topicCategoriesRepository.findById(id);

    if (!topicCategory) {
      throw new NotFoundException(`Topic category with id "${id}" was not found`);
    }

    return topicCategory;
  }

  async findBySlug(slug: string): Promise<TopicCategory> {
    const topicCategory = await this.topicCategoriesRepository.findBySlug(slug);

    if (!topicCategory) {
      throw new NotFoundException(
        `Topic category with slug "${slug}" was not found`,
      );
    }

    return topicCategory;
  }

  async update(
    id: string,
    dto: UpdateTopicCategoryDto,
  ): Promise<TopicCategory> {
    const topicCategory = await this.findOne(id);

    if (dto.nameUk !== undefined) {
      topicCategory.nameUk = dto.nameUk;
    }

    if (dto.description !== undefined) {
      topicCategory.description = dto.description;
    }

    if (dto.promptHints !== undefined) {
      topicCategory.promptHints = dto.promptHints;
    }

    if (dto.enabled !== undefined) {
      topicCategory.enabled = dto.enabled;
    }

    if (dto.suggestionsPerRun !== undefined) {
      topicCategory.suggestionsPerRun = dto.suggestionsPerRun;
    }

    return this.topicCategoriesRepository.save(topicCategory);
  }

  async softDelete(id: string): Promise<void> {
    const topicCategory = await this.findOne(id);

    topicCategory.deletedAt = new Date();

    await this.topicCategoriesRepository.save(topicCategory);
  }

  async restore(id: string): Promise<TopicCategory> {
    const topicCategory = await this.topicCategoriesRepository.findById(id, true);

    if (!topicCategory) {
      throw new NotFoundException(`Topic category with id "${id}" was not found`);
    }

    topicCategory.deletedAt = null;

    return this.topicCategoriesRepository.save(topicCategory);
  }
}
