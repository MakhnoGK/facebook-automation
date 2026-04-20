import { NotificationLevel } from '@facebook-automation/shared';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import type { NotificationEventCategory } from '../constants/notification-events.catalog';

export interface AdminNotificationPreferenceDto {
  eventKey: string;
  category: NotificationEventCategory;
  label: string;
  description: string;
  severity: NotificationLevel;
  enabled: boolean;
  quietHoursFrom: number | null;
  quietHoursTo: number | null;
}

export interface AdminNotificationCategoryDto {
  key: NotificationEventCategory;
  label: string;
  preferences: AdminNotificationPreferenceDto[];
}

export interface AdminNotificationPreferencesResponseDto {
  categories: AdminNotificationCategoryDto[];
}

export class UpdateNotificationPreferenceDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  @Max(23)
  quietHoursFrom?: number | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  @Max(23)
  quietHoursTo?: number | null;
}

const NOTIFICATION_LEVELS: NotificationLevel[] = [
  NotificationLevel.INFO,
  NotificationLevel.WARNING,
  NotificationLevel.ERROR,
];

export class SendTestNotificationDto {
  @IsOptional()
  @IsIn(NOTIFICATION_LEVELS)
  level?: NotificationLevel;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  message?: string;
}
