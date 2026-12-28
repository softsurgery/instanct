import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  ApiPaginatedResponse,
  IQueryObject,
  PageDto,
  toDto,
  toDtoArray,
} from '@softsurgery/nsa-database';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { LogInterceptor } from '@softsurgery/nsa-logger/decorators/logger.interceptor';
import { LogEvent } from '@softsurgery/nsa-logger/decorators/log-event.decorator';
import { EventType } from '@softsurgery/nsa-logger/enums/event-type.registry';
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { AppSessionService } from '../services/app-session.service';
import { CreateAppSessionDto } from '../dtos/create-app-session.dto';
import { ResponseAppSessionDto } from '../dtos/response-app-session.dto';
import { ResponseSessionTimelineEntryDto } from '../dtos/session-timeline.dto';

@ApiTags('current-session')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@UseInterceptors(LogInterceptor)
@Controller({
  version: '1',
  path: '/current-session',
})
export class AppCurrentSessionController {
  constructor(private readonly appSessionService: AppSessionService) {}

  @Get('/list')
  async findAllUserSessions(
    @Query() query: IQueryObject,
    @Req() req: AdvancedRequest,
  ): Promise<PageDto<ResponseAppSessionDto>> {
    const paginated = await this.appSessionService.findAllPaginatedUserSessions(
      query,
      req.user?.sub,
    );
    return {
      ...paginated,
      data: toDtoArray(ResponseAppSessionDto, paginated.data),
    };
  }

  @Get('/all')
  async findAllSessions(
    @Query() query: IQueryObject,
    @Req() req: AdvancedRequest,
  ): Promise<ResponseAppSessionDto[]> {
    return toDtoArray(
      ResponseAppSessionDto,
      await this.appSessionService.findAllUserSessions(query, req.user?.sub),
    );
  }

  @Get('/active-list')
  @ApiPaginatedResponse(ResponseAppSessionDto)
  async findAllPaginatedActiveSessions(
    @Query() query: IQueryObject,
    @Req() req: AdvancedRequest,
  ): Promise<PageDto<ResponseAppSessionDto>> {
    const paginated =
      await this.appSessionService.findAllPaginatedActiveUserSessions(
        query,
        req.user?.sub,
      );
    return {
      ...paginated,
      data: toDtoArray(ResponseAppSessionDto, paginated.data),
    };
  }

  @Get('/active-all')
  async findAllActiveSessions(
    @Query() query: IQueryObject,
    @Req() req: AdvancedRequest,
  ): Promise<ResponseAppSessionDto[]> {
    return toDtoArray(
      ResponseAppSessionDto,
      await this.appSessionService.findAllActiveUserSessions(
        query,
        req.user?.sub,
      ),
    );
  }

  @Get('/:id/timeline')
  async getTimeline(
    @Param('id') id: number,
    @Req() req: AdvancedRequest,
  ): Promise<ResponseSessionTimelineEntryDto[]> {
    return this.appSessionService.getTimeline(Number(id), req.user?.sub);
  }

  @Post('/start')
  @LogEvent(EventType.SESSION_START)
  async start(
    @Body() createSessionDto: CreateAppSessionDto,
    @Req() req: AdvancedRequest,
  ): Promise<ResponseAppSessionDto> {
    const session = await this.appSessionService.start(
      createSessionDto,
      req.user?.sub,
    );
    req.logInfo = {
      sessionId: session.id,
      sessionType: session.sessionType,
    };
    return toDto(ResponseAppSessionDto, session);
  }

  @Put('/update/:id')
  @LogEvent(EventType.SESSION_UPDATE)
  async update(
    @Param('id') id: number,
    @Body() updateSessionDto: Partial<CreateAppSessionDto>,
    @Req() req: AdvancedRequest,
  ): Promise<ResponseAppSessionDto> {
    const session = await this.appSessionService.updateDetails(
      id,
      updateSessionDto,
    );
    if (session) {
      req.logInfo = {
        sessionId: session.id,
        sessionType: session.sessionType,
      };
    }
    return toDto(ResponseAppSessionDto, session);
  }

  @Put('/end/:id')
  @LogEvent(EventType.SESSION_END)
  async end(
    @Param('id') id: number,
    @Req() req: AdvancedRequest,
  ): Promise<ResponseAppSessionDto | null> {
    const session = await this.appSessionService.end(id);
    if (session) {
      req.logInfo = {
        sessionId: session.id,
      };
    }
    return session ? toDto(ResponseAppSessionDto, session) : null;
  }
}
