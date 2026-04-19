import { IsObject, IsOptional } from 'class-validator';

export class RunJobDto {
  @IsOptional()
  @IsObject()
  payload?: Record<string, unknown>;
}
