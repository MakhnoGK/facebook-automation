import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CancelWorkflowRunDto {
  @ApiProperty({
    description: 'Reason explaining why the workflow run is being cancelled',
    maxLength: 4000,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  reason!: string;
}
