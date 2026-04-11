import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { InternalApiKeyGuard } from '../../common/guards/internal-api-key.guard';
import { FacebookCredentialsService } from './facebook-credentials.service';
import { FacebookCredentialsStatusDto } from './dto/facebook-credentials-status.dto';
import { UpdateFacebookCredentialsDto } from './dto/update-facebook-credentials.dto';

@ApiTags('internal-credentials')
@ApiHeader({
  name: 'x-internal-key',
  required: true,
  description: 'Internal API key',
})
@Controller('credentials/facebook')
@UseGuards(InternalApiKeyGuard)
export class CredentialsController {
  constructor(
    private readonly facebookCredentialsService: FacebookCredentialsService,
  ) {}

  @Get('status')
  @ApiOperation({ summary: 'Read Facebook token status for internal automation' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Facebook token status returned successfully',
    type: FacebookCredentialsStatusDto,
  })
  async getStatus(): Promise<FacebookCredentialsStatusDto> {
    return this.facebookCredentialsService.getStatus();
  }

  @Patch()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Persist refreshed Facebook user/page tokens after an internal refresh flow',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Facebook tokens updated successfully',
    type: FacebookCredentialsStatusDto,
  })
  async updateCredentials(
    @Body() dto: UpdateFacebookCredentialsDto,
  ): Promise<FacebookCredentialsStatusDto> {
    return this.facebookCredentialsService.updateCredentialsFromInternalApi(dto);
  }
}
