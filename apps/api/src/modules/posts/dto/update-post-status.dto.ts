import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PostStatus } from '@facebook-automation/shared';

export class UpdatePostStatusDto {
  @IsEnum(PostStatus)
  status!: PostStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  systemNote?: string;
}
