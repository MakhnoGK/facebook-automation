import { IsEnum } from 'class-validator';
import { PostStatus } from '@facebook-automation/shared';

export class UpdatePostStatusDto {
  @IsEnum(PostStatus)
  status!: PostStatus;
}
