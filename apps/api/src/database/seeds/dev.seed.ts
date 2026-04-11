import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { PostStatus } from '@facebook-automation/shared';
import dataSource from '../data-source';
import {
  FacebookPostStatus,
  PostEntity,
  PostSourceName,
} from '../../modules/posts/entities/post.entity';

const logger = new Logger('DevSeed');

interface SeedPostRow {
  sourceUrl: string;
  sourceTitle: string;
  sourceName: PostSourceName;
  rawContent: string;
  status: PostStatus;
  generatedText?: string;
  imagePrompt?: string;
  imageUrl?: string;
  scorerScore?: number;
  scorerRecommendation?: string;
  scorerDimensions?: Record<string, number>;
  scorerReasoning?: string;
  scorerImprovement?: string;
  suggestedForGroups?: boolean;
  scheduledAt?: Date;
  fbPostId?: string;
  fbStatus?: FacebookPostStatus;
  publishedAt?: Date;
}

const samplePosts: SeedPostRow[] = [
  {
    sourceUrl: 'https://arxiv.org/abs/2401.00001',
    sourceTitle: 'A new compact fusion benchmark for scientific reasoning',
    sourceName: PostSourceName.ARXIV,
    rawContent: 'Researchers proposed a benchmark for evaluating compact models on scientific reasoning tasks.',
    status: PostStatus.DRAFT,
  },
  {
    sourceUrl: 'https://dev.to/example/open-hardware-microscope-for-classrooms-1abc',
    sourceTitle: 'Open hardware microscope for classrooms',
    sourceName: PostSourceName.DEVTO,
    rawContent: 'An open hardware project packages a low-cost microscope design for school labs.',
    generatedText: 'A low-cost open hardware microscope could make lab-grade observation accessible to more classrooms.',
    scorerScore: 7.8,
    scorerRecommendation: 'Approve with light editing',
    scorerDimensions: {
      novelty: 8.2,
      clarity: 7.4,
      relevance: 7.8,
    },
    status: PostStatus.PENDING_REVIEW,
  },
  {
    sourceUrl: 'https://arxiv.org/abs/2401.00099',
    sourceTitle: 'Robots learn safer warehouse navigation from synthetic collisions',
    sourceName: PostSourceName.ARXIV,
    rawContent: 'A robotics paper explores training navigation policies with simulated crash scenarios to improve safety.',
    generatedText: 'What if robots could learn to avoid warehouse accidents before touching a real floor? A new study uses synthetic collision scenarios to train safer navigation policies.',
    imagePrompt: 'Editorial illustration of autonomous warehouse robots navigating shelves with highlighted safe paths, flat design, modern tech aesthetic',
    status: PostStatus.GENERATED,
  },
  {
    sourceUrl: 'https://reddit.com/r/science/comments/example-approved',
    sourceTitle: 'Researchers map a new exoplanet atmosphere signature',
    sourceName: PostSourceName.REDDIT,
    rawContent: 'A research summary describes a new atmospheric signature observed on a distant exoplanet.',
    generatedText: 'Astronomers may have identified a new atmospheric signature on a distant exoplanet, offering another clue about planetary chemistry beyond our solar system.',
    imagePrompt: 'A cinematic illustration of an exoplanet atmosphere being analyzed by a space telescope',
    scheduledAt: new Date('2026-04-05T09:00:00.000Z'),
    status: PostStatus.APPROVED,
    suggestedForGroups: true,
  },
  {
    sourceUrl: 'https://arxiv.org/abs/2401.00002',
    sourceTitle: 'Why this protein-folding claim does not hold up',
    sourceName: PostSourceName.ARXIV,
    rawContent: 'A critical review points out missing controls in a protein-folding claim.',
    generatedText: 'The underlying paper misses several controls, which makes the headline claim hard to support.',
    scorerScore: 4.1,
    scorerRecommendation: 'Reject',
    scorerReasoning: 'The source is interesting but too speculative for the page editorial standard.',
    scorerImprovement: 'Wait for peer review or a stronger independent confirmation.',
    status: PostStatus.REJECTED,
  },
  {
    sourceUrl: 'https://apod.nasa.gov/apod/ap260402.html',
    sourceTitle: 'Antarctic ice shelf seen from orbit',
    sourceName: PostSourceName.NASA_APOD,
    rawContent: 'A satellite view of an Antarctic ice shelf reveals rapid surface changes over a single melt season.',
    generatedText: 'Today\u2019s NASA APOD: a satellite view of an Antarctic ice shelf shows how quickly climate-linked shifts can emerge in a single melt season.',
    imageUrl: 'https://images.example.com/posts/antarctic-ice-shelf.jpg',
    fbPostId: 'fb_post_1234567890',
    fbStatus: FacebookPostStatus.PUBLISHED,
    publishedAt: new Date('2026-04-02T14:30:00.000Z'),
    status: PostStatus.PUBLISHED,
  },
];

const seed = async (): Promise<void> => {
  await dataSource.initialize();

  try {
    const postRepository = dataSource.getRepository(PostEntity);

    for (const samplePost of samplePosts) {
      const existingPost = await postRepository
        .createQueryBuilder('post')
        .where('post.source_url = :sourceUrl', {
          sourceUrl: samplePost.sourceUrl,
        })
        .getOne();

      const post = existingPost
        ? postRepository.merge(existingPost, samplePost)
        : postRepository.create(samplePost);

      await postRepository.save(post);
    }

    logger.log(`Seeded ${samplePosts.length} sample posts.`);
  } finally {
    await dataSource.destroy();
  }
};

void seed();
