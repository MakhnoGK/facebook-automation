import { IsString, MaxLength } from 'class-validator';

export class UpdateGeneratedPostDto {
  @IsString()
  @MaxLength(2000)
  generatedText!: string;

  @IsString()
  @MaxLength(1000)
  imagePrompt!: string;
}
