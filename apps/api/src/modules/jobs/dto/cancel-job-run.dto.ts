import { IsString, MinLength } from 'class-validator';

export class CancelJobRunDto {
  @IsString()
  @MinLength(1)
  reason!: string;
}
