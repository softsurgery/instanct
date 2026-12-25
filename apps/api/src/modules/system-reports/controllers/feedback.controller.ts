import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Request,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LogInterceptor } from '@softsurgery/nsa-logger/decorators/logger.interceptor';
import { FeedbackService } from '../services/feedback.service';
import { IQueryObject } from '@softsurgery/nsa-database';
import { ResponseFeedbackDto } from '../dtos/feedback/response-feedback.dto';
import { PageDto } from '@softsurgery/nsa-database';
import { toDto, toDtoArray } from '@softsurgery/nsa-database';
import { LogEvent } from '@softsurgery/nsa-logger/decorators/log-event.decorator';
import { EventType } from 'src/app/enums/event-type.enum';
import { CreateFeedbackDto } from '../dtos/feedback/create-feedback.dto';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';

@ApiTags('feedback')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@UseInterceptors(LogInterceptor)
@Controller({
  version: '1',
  path: '/feedback',
})
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('/list')
  async findAllPaginated(
    @Query() query: IQueryObject,
  ): Promise<PageDto<ResponseFeedbackDto>> {
    const paginated = await this.feedbackService.findAllPaginated(query);
    return {
      ...paginated,
      data: toDtoArray(ResponseFeedbackDto, paginated.data),
    };
  }

  @Get('/all')
  async findAll(
    @Query() options: IQueryObject,
  ): Promise<ResponseFeedbackDto[]> {
    return toDtoArray(
      ResponseFeedbackDto,
      await this.feedbackService.findAll(options),
    );
  }

  @Get(':id')
  async findOneById(
    @Param('id') id: string,
  ): Promise<ResponseFeedbackDto | null> {
    return toDto(
      ResponseFeedbackDto,
      await this.feedbackService.findOneById(id),
    );
  }

  @Post()
  @LogEvent(EventType.FEEDBACK_CREATE)
  async create(
    @Body() createFeedbackDto: CreateFeedbackDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseFeedbackDto> {
    const fingerprint =
      (req.headers['x-device-fingerprint'] as string) || undefined;
    const feedback = await this.feedbackService.create(createFeedbackDto, {
      userId: req?.user?.sub,
      fingerprint,
    });
    req.logInfo = {
      feedbackId: feedback.id,
      category: feedback.category,
    };
    return toDto(ResponseFeedbackDto, feedback);
  }

  @Delete(':id')
  @LogEvent(EventType.FEEDBACK_DELETE)
  async delete(
    @Param('id') id: string,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseFeedbackDto | null> {
    const feedback = await this.feedbackService.findOneById(id);
    await this.feedbackService.softDelete(id);
    req.logInfo = {
      feedbackId: id,
      category: feedback?.category,
    };
    return toDto(ResponseFeedbackDto, feedback);
  }
}
