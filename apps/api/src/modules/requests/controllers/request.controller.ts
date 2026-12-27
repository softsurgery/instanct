import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Request,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LogInterceptor } from '@softsurgery/nsa-logger/decorators/logger.interceptor';
import { NotificationInterceptor } from '@softsurgery/nsa-notifications/decorators/notification.interceptor';
import { RequestService } from '../services/request.service';
import { ApiPaginatedResponse } from '@softsurgery/nsa-database';
import { ResponseRequestDto } from '../dtos/response-request.dto';
import { IQueryObject } from '@softsurgery/nsa-database';
import { PageDto } from '@softsurgery/nsa-database';
import { toDto, toDtoArray } from '@softsurgery/nsa-database';
import { CreateRequestDto } from '../dtos/create-request.dto';
import { UpdateRequestDto } from '../dtos/update-request.dto';
import { LogEvent } from '@softsurgery/nsa-logger/decorators/log-event.decorator';
import { EventType } from 'src/app/enums/event-type.enum';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { BatchNotify } from '@softsurgery/nsa-notifications/decorators/notify.decorator';
import { NotificationType } from 'src/app/enums/notification-type.enum';
import { UserService } from 'src/modules/users/services/user.service';
import { identifyUser } from '@softsurgery/nsa-um/utils/identify-user';
import { UserEntity } from 'src/modules/users/entities/user.entity';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { BasicPermissions } from 'src/app/enums/basic-permissions.enum';
import { Permissions, Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { assertOwnerOrAdmin } from '@softsurgery/nsa-auth/utils/ownership';

@ApiTags('requests')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@UseInterceptors(LogInterceptor)
@UseInterceptors(NotificationInterceptor)
@Controller({
  version: '1',
  path: '/requests',
})
export class RequestController {
  constructor(
    private readonly requestService: RequestService,
    private readonly userService: UserService,
  ) {}

  @Get('/list')
  @Roles(BasicRoles.Admin)
  @Permissions(BasicPermissions.READ_REQUEST)
  @ApiPaginatedResponse(ResponseRequestDto)
  async findAllPaginated(
    @Query() query: IQueryObject,
  ): Promise<PageDto<ResponseRequestDto>> {
    const paginated = await this.requestService.findAllPaginated(query);
    return {
      ...paginated,
      data: toDtoArray(ResponseRequestDto, paginated.data),
    };
  }

  @Get('/all')
  @Roles(BasicRoles.Admin)
  @Permissions(BasicPermissions.READ_REQUEST)
  async findAll(@Query() query: IQueryObject): Promise<ResponseRequestDto[]> {
    const requests = await this.requestService.findAll(query);
    return toDtoArray(ResponseRequestDto, requests);
  }

  @Get('/incoming/list')
  async findAllIncomingNonPaginated(
    @Query() query: IQueryObject,
    @Request() req: AdvancedRequest,
  ): Promise<PageDto<ResponseRequestDto>> {
    if (!req?.user?.sub) {
      throw new Error('User not authenticated');
    }
    const paginated = await this.requestService.findIncomingRequestsPaginated(
      query,
      req.user.sub,
    );
    return {
      ...paginated,
      data: toDtoArray(ResponseRequestDto, paginated.data),
    };
  }

  @Get('/outgoing/list')
  async findAllOutgoingNonPaginated(
    @Query() query: IQueryObject,
    @Request() req: AdvancedRequest,
  ): Promise<PageDto<ResponseRequestDto>> {
    if (!req?.user?.sub) {
      throw new Error('User not authenticated');
    }
    const paginated = await this.requestService.findOutgoingRequestsPaginated(
      query,
      req.user.sub,
    );
    return {
      ...paginated,
      data: toDtoArray(ResponseRequestDto, paginated.data),
    };
  }

  @Get(':id')
  async findOneById(
    @Param('id') id: string,
    @Query() query: IQueryObject,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseRequestDto | null> {
    const request = await this.requestService.findOneById(id, query.join);
    if (request) {
      const participants = await this.requestService.findOneById(
        id,
        'session,session.user,receivers',
      );
      assertOwnerOrAdmin(req, [
        participants?.session?.userId,
        participants?.session?.user?.id,
        ...(participants?.receivers?.map((receiver) => receiver.id) ?? []),
      ]);
    }
    return toDto(ResponseRequestDto, request);
  }

  @Post()
  @LogEvent(EventType.REQUEST_CREATED)
  @BatchNotify(NotificationType.REQUEST_RECEIVED)
  async create(
    @Body() createRequestDto: CreateRequestDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseRequestDto | null> {
    if (!req?.user?.sub) return null;
    const user = (await this.userService.findOneById(
      req.user.sub,
    )) as UserEntity;
    const request = await this.requestService.sendRequest(
      createRequestDto,
      req.user.sub,
    );
    req.logInfo = {
      requestId: request.id,
    };
    req.batchNotificationInfo = [
      {
        type: NotificationType.REQUEST_RECEIVED,
        entries: createRequestDto.receiverIds.map((receiverId) => ({
          userId: receiverId,
          payload: {
            requestId: request.id,
            senderId: req?.user?.sub,
            senderIdentification: identifyUser(user),
            pictureId: user?.pictureId,
          },
        })),
      },
    ];
    return toDto(ResponseRequestDto, request);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateRequestDto: UpdateRequestDto,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseRequestDto | null> {
    if (!req?.user?.sub) return null;

    const request = await this.requestService.updateRequestDetails(
      Number(id),
      req.user.sub,
      updateRequestDto,
    );

    return toDto(ResponseRequestDto, request);
  }
}
