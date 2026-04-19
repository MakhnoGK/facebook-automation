import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ListTopicCategoriesDto } from './dto/list-topic-categories.dto';
import { TopicCategory } from './entities/topic-category.entity';

@Injectable()
export class TopicCategoriesRepository {
  constructor(
    @InjectRepository(TopicCategory)
    private readonly topicCategoryRepository: Repository<TopicCategory>,
  ) {}

  create(payload: Partial<TopicCategory>): TopicCategory {
    return this.topicCategoryRepository.create(payload);
  }

  async save(topicCategory: TopicCategory): Promise<TopicCategory> {
    return this.topicCategoryRepository.save(topicCategory);
  }

  async findAll(filters: ListTopicCategoriesDto): Promise<TopicCategory[]> {
    const query = this.topicCategoryRepository.createQueryBuilder('topicCategory');

    if (filters.includeDeleted) {
      query.withDeleted();
    } else {
      query.andWhere('topicCategory.deleted_at IS NULL');
    }

    if (filters.enabled !== undefined) {
      query.andWhere('topicCategory.enabled = :enabled', {
        enabled: filters.enabled,
      });
    }

    return query.orderBy('topicCategory.created_at', 'DESC').getMany();
  }

  async findById(
    id: string,
    includeDeleted = false,
  ): Promise<TopicCategory | null> {
    return this.topicCategoryRepository.findOne({
      where: { id },
      withDeleted: includeDeleted,
    });
  }

  async findBySlug(
    slug: string,
    includeDeleted = false,
  ): Promise<TopicCategory | null> {
    return this.topicCategoryRepository.findOne({
      where: { slug },
      withDeleted: includeDeleted,
    });
  }
}
