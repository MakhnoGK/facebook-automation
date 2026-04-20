import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import type {
  AdminNotificationPreferenceDto,
  AdminNotificationPreferencesResponseDto,
} from './dto/admin-notifications.dto';
import {
  SendTestNotificationDto,
  UpdateNotificationPreferenceDto,
} from './dto/admin-notifications.dto';
import { NotificationsAdminService } from './notifications-admin.service';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(ApiKeyGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsAdminService: NotificationsAdminService,
  ) {}

  @Get('preferences')
  @ApiOperation({ summary: 'List notification preferences grouped by category' })
  async getPreferences(): Promise<AdminNotificationPreferencesResponseDto> {
    return this.notificationsAdminService.getPreferences();
  }

  @Put('preferences/:eventKey')
  @ApiOperation({ summary: 'Update preferences for an event' })
  async updatePreference(
    @Param('eventKey') eventKey: string,
    @Body() dto: UpdateNotificationPreferenceDto,
  ): Promise<AdminNotificationPreferenceDto> {
    return this.notificationsAdminService.updatePreference(eventKey, dto);
  }

  @Post('test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a test notification to the active channel' })
  async sendTest(
    @Body() dto: SendTestNotificationDto,
  ): Promise<{ status: 'sent' }> {
    return this.notificationsAdminService.sendTestNotification({
      ...(dto.level === undefined ? {} : { level: dto.level }),
      ...(dto.message === undefined ? {} : { message: dto.message }),
    });
  }
}
