import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Request,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LogInterceptor } from '@softsurgery/nsa-logger/decorators/logger.interceptor';
import { BugService } from '../services/bug.service';
import { IQueryObject } from '@softsurgery/nsa-database';
import { ResponseBugDto } from '../dtos/bug/response-bug.dto';
import { PageDto } from '@softsurgery/nsa-database';
import { toDto, toDtoArray } from '@softsurgery/nsa-database';
import { LogEvent } from '@softsurgery/nsa-logger/decorators/log-event.decorator';
import { EventType } from 'src/app/enums/event-type.enum';
import { CreateBugDto } from '../dtos/bug/create-bug.dto';
import { UpdateBugDto } from '../dtos/bug/update-bug.dto';
import { BugStatus } from '../enums/bug-status.enum';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { BasicPermissions } from 'src/app/enums/basic-permissions.enum';
import {
  Permissions,
  Roles,
} from '@softsurgery/nsa-auth/utils/permissions-strategy';

@ApiTags('bug')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@UseInterceptors(LogInterceptor)
@Controller({
  version: '1',
  path: '/bug',
})
export class BugController {
  constructor(private readonly bugService: BugService) {}

  @Get('/list')
  async findAllPaginated(
    @Query() query: IQueryObject,
  ): Promise<PageDto<ResponseBugDto>> {
    const paginated = await this.bugService.findAllPaginated(query);
    return {
      ...paginated,
      data: toDtoArray(ResponseBugDto, paginated.data),
    };
  }

  @Get('/all')
  async findAll(@Query() options: IQueryObject): Promise<ResponseBugDto[]> {
    return toDtoArray(ResponseBugDto, await this.bugService.findAll(options));
  }

  @Get(':id')
  async findOneById(@Param('id') id: string): Promise<ResponseBugDto | null> {
    return toDto(ResponseBugDto, await this.bugService.findOneById(id));
  }

  @Post()
  @LogEvent(EventType.BUG_CREATE)
  async create(
    @Body() createBugDto: CreateBugDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseBugDto> {
    const fingerprint =
      (req.headers['x-device-fingerprint'] as string) || undefined;
    const bug = await this.bugService.create(createBugDto, {
      userId: req?.user?.sub,
      fingerprint,
    });
    req.logInfo = {
      bugId: bug.id,
      variant: bug.variant,
    };
    return toDto(ResponseBugDto, bug);
  }

  @Put(':id')
  @LogEvent(EventType.BUG_UPDATE)
  async update(
    @Param('id') id: string,
    @Body() updateBugDto: UpdateBugDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseBugDto | null> {
    const bug = await this.bugService.update(id, updateBugDto);
    req.logInfo = {
      bugId: bug?.id,
      variant: bug?.variant,
    };
    return toDto(ResponseBugDto, bug);
  }

  @Delete(':id')
  @LogEvent(EventType.BUG_DELETE)
  async delete(
    @Param('id') id: string,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseBugDto | null> {
    const bug = await this.bugService.findOneById(id);
    await this.bugService.softDelete(id);
    req.logInfo = {
      bugId: id,
      variant: bug?.variant,
    };
    return toDto(ResponseBugDto, bug);
  }

  @Patch(':id/status')
  @Roles(BasicRoles.Admin)
  @Permissions(BasicPermissions.UPDATE_BUG_STATUS)
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: BugStatus,
    @Body('notify') notify?: boolean,
  ): Promise<ResponseBugDto> {
    const bug = await this.bugService.updateStatus(id, status, notify ?? true);
    return toDto(ResponseBugDto, bug);
  }
}
