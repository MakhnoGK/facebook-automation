import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class BulkRejectSuggestionsDto {
  @ApiProperty({
    description: 'Suggestion ids to reject in a single request',
    type: [String],
    maxItems: 50,
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(50)
  @IsUUID(undefined, { each: true })
  ids!: string[];

  @ApiPropertyOptional({
    description: 'Optional rejection reason applied to every rejected suggestion',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class BulkRejectSuggestionSkipDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  reason!: string;
}

export class BulkRejectSuggestionsResponseDto {
  @ApiProperty()
  rejectedCount!: number;

  @ApiProperty({
    type: () => [BulkRejectSuggestionSkipDto],
  })
  skipped!: BulkRejectSuggestionSkipDto[];
}
