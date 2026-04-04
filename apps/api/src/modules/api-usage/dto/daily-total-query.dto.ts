import { IsEnum } from 'class-validator';
import { ApiProvider } from '../entities/api-usage.entity';

export class DailyTotalQueryDto {
  @IsEnum(ApiProvider)
  provider!: ApiProvider;
}
