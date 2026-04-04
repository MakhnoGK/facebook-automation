import { IsString, Matches, MaxLength } from 'class-validator';

const IMAGE_URL_OR_PATH_PATTERN = /^(https?:\/\/\S+|\/[\w./-]+)$/;

export class UpdatePostImageDto {
  @IsString()
  @MaxLength(2048)
  @Matches(IMAGE_URL_OR_PATH_PATTERN, {
    message: 'imageUrl must be a valid URL or absolute local path',
  })
  imageUrl!: string;
}
