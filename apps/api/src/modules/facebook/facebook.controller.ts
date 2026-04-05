import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiKeyGuard } from '../../common/guards/api-key.guard';
import {
  PublishService,
  type PublishApprovedPostResult,
} from './publish.service';

@ApiTags('posts')
@ApiBearerAuth()
@Controller('posts')
@UseGuards(ApiKeyGuard)
export class FacebookController {
  constructor(private readonly publishService: PublishService) {}

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish an approved post to Facebook' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Publishing outcome returned successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Post must be in approved status to publish',
  })
  async publishPost(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PublishApprovedPostResult> {
    return this.publishService.publishApprovedPost(id);
  }
}
