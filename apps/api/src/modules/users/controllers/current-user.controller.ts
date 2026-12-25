import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Put,
  Query,
  Request,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { toDto, toDtoArray } from '@softsurgery/nsa-database';
import { LogInterceptor } from '@softsurgery/nsa-logger/decorators/logger.interceptor';
import { LogEvent } from '@softsurgery/nsa-logger/decorators/log-event.decorator';
import { EventType } from 'src/app/enums/event-type.enum';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { UserService } from '../services/user.service';
import { ResponseUserDto } from '../dtos/user/response-user.dto';
import { UpdateUserDto } from '../dtos/user/update-user.dto';
import { UserConfigurationService } from '../services/user-configuration.service';
import { UpdateUserMapConfigurationDto } from '../dtos/configurations/update-map-configuration.dto';
import { ResponseConfigurationNamespaceDto } from '@softsurgery/nsa-configurations/dtos/namespace/response-configuration-namespace.dto';
import { UpdateUserCoverDto } from '../dtos/user/update-user-cover.dto';
import { UpdateUserIndustriesDto } from '../dtos/user/update-user-industries.dto';
import { UserBookmarkService } from '../services/user-bookmark.service';
import { ResponseUserBookmarkDto } from '../dtos/user-bookmark/response-user-bookmark.dto';
import { IQueryObject } from '@softsurgery/nsa-database';
import { PageDto } from '@softsurgery/nsa-database';
import { identifyUser } from '@softsurgery/nsa-um/utils/identify-user';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';

@ApiTags('current-user')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@UseInterceptors(LogInterceptor)
@Controller({
  version: '1',
  path: '/current-user',
})
export class CurrentUserController {
  constructor(
    private readonly userService: UserService,
    private readonly userConfigurationService: UserConfigurationService,
    private readonly userBookmarkService: UserBookmarkService,
  ) {}

  @Get('')
  async findCurrentUser(
    @Request() req: AdvancedRequest,
    @Query('join') join?: string,
  ): Promise<ResponseUserDto | null> {
    if (!req?.user?.sub) {
      return null;
    }
    const user = await this.userService.findOneById(req?.user?.sub, { join });
    return toDto(ResponseUserDto, user);
  }

  @Get('/configurations/maps/current')
  async getCurrentUserMapConfiguration(
    @Request() req: AdvancedRequest,
  ): Promise<ResponseConfigurationNamespaceDto | null> {
    if (!req?.user?.sub) {
      return null;
    }
    const config =
      await this.userConfigurationService.getPersonalMapConfiguration(
        req?.user?.sub,
      );
    return toDto(ResponseConfigurationNamespaceDto, config);
  }

  @Get('/bookmarks/list')
  async getPaginatedCurrentUserBookmarks(
    @Query() query: IQueryObject,
    @Request() req: AdvancedRequest,
  ): Promise<PageDto<ResponseUserBookmarkDto> | null> {
    if (!req?.user?.sub) {
      return null;
    }
    const paginated = await this.userBookmarkService.findAllPaginatedByUser(
      query,
      req.user.sub,
    );
    return {
      ...paginated,
      data: toDtoArray(ResponseUserBookmarkDto, paginated.data),
    };
  }

  @Put()
  @LogEvent(EventType.USER_UPDATE)
  async updateCurrentUser(
    @Body() updateUserDto: UpdateUserDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseUserDto | null> {
    if (!req?.user?.sub) {
      return null;
    }
    const user = await this.userService.extendedUpdate(
      req?.user?.sub,
      updateUserDto,
    );
    req.logInfo = {
      targetUserId: user?.id,
      targetName: identifyUser(user),
    };
    return toDto(ResponseUserDto, user);
  }

  @Put('/configuration/maps/current')
  @LogEvent(EventType.USER_UPDATE)
  async updateCurrentUserMapConfiguration(
    @Body() updateUserMapConfigurationDto: UpdateUserMapConfigurationDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseConfigurationNamespaceDto | null> {
    if (!req?.user?.sub) {
      return null;
    }
    const config =
      await this.userConfigurationService.updatePersonalMapConfiguration(
        req.user.sub,
        updateUserMapConfigurationDto,
      );
    const user = await this.userService.findOneById(req.user.sub);
    req.logInfo = {
      targetUserId: req.user.sub,
      targetName: identifyUser(user),
    };
    return toDto(ResponseConfigurationNamespaceDto, config);
  }

  @Put('/industries')
  @LogEvent(EventType.USER_UPDATE)
  async updateCurrentUserIndustries(
    @Body() updateUserIndustriesDto: UpdateUserIndustriesDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseUserDto | null> {
    if (!req?.user?.sub) {
      return null;
    }
    const user = await this.userService.updateIndustries(
      req.user.sub,
      updateUserIndustriesDto.industries,
    );
    req.logInfo = {
      targetUserId: req.user.sub,
      targetName: identifyUser(user),
    };
    return toDto(ResponseUserDto, user);
  }

  @Put('/cover')
  @LogEvent(EventType.USER_UPDATE_COVER)
  async updateCurrentUserCover(
    @Body() updateUserCoverDto: UpdateUserCoverDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseUserDto | null> {
    if (!req?.user?.sub) {
      return null;
    }
    const user = await this.userService.updateCover(
      req?.user?.sub,
      updateUserCoverDto.coverId,
    );
    req.logInfo = {
      targetUserId: user?.id,
      fullname: identifyUser(user),
    };
    return toDto(ResponseUserDto, user);
  }

  @Delete('/')
  @LogEvent(EventType.USER_DELETE)
  async deleteCurrent(
    @Request() req: AdvancedRequest,
  ): Promise<ResponseUserDto | null> {
    if (!req?.user?.sub) {
      return null;
    }
    const user = await this.userService.softDelete(req.user.sub);
    req.logInfo = {
      targetUserId: user?.id || req.user.sub,
      targetName: identifyUser(user),
    };
    return toDto(ResponseUserDto, user);
  }
}
