import { Controller, Get, Headers, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  ApiPaginatedResponse,
  IQueryObject,
  PageDto,
  toDtoArray,
} from '@softsurgery/nsa-database';
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { AppSessionService } from '../services/app-session.service';
import { ResponseAppSessionDto } from '../dtos/response-app-session.dto';

@ApiTags('session')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@Controller({
  version: '1',
  path: '/session',
})
export class AppSessionController {
  constructor(private readonly appSessionService: AppSessionService) {}

  @Get('/list')
  async findAllPaginated(
    @Query() query: IQueryObject,
  ): Promise<PageDto<ResponseAppSessionDto>> {
    const paginated = await this.appSessionService.findAllPaginated(query);
    return {
      ...paginated,
      data: toDtoArray(ResponseAppSessionDto, paginated.data),
    };
  }

  @Get('/all')
  async findAll(
    @Query() options: IQueryObject,
  ): Promise<ResponseAppSessionDto[]> {
    return toDtoArray(
      ResponseAppSessionDto,
      await this.appSessionService.findAll(options),
    );
  }

  @Get('/active-list/:userId')
  @ApiPaginatedResponse(ResponseAppSessionDto)
  async findAllPaginatedActiveUserSessions(
    @Query() query: IQueryObject,
    @Param('userId') userId: string,
  ): Promise<PageDto<ResponseAppSessionDto>> {
    const paginated = await this.appSessionService.findAllPaginatedUserSessions(
      query,
      userId,
    );
    return {
      ...paginated,
      data: toDtoArray(ResponseAppSessionDto, paginated.data),
    };
  }

  @Get('/active-all/:userId')
  async findAllActiveUserSessions(
    @Query() query: IQueryObject,
    @Param('userId') userId: string,
    @Headers('x-timezone') timezone?: string,
  ): Promise<ResponseAppSessionDto[]> {
    return toDtoArray(
      ResponseAppSessionDto,
      await this.appSessionService.findAllActiveUserSessions(
        query,
        userId,
        timezone,
      ),
    );
  }
}
