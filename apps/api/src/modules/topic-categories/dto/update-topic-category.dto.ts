import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateTopicCategoryDto } from './create-topic-category.dto';

export class UpdateTopicCategoryDto extends PartialType(
  OmitType(CreateTopicCategoryDto, ['slug'] as const),
) {}
