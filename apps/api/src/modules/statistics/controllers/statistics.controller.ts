import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  Query,
  Req,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { SessionType } from '@softsurgery/nsa-sessions/enums/session-type.registry';
import { SessionStatisticsService } from '../services/session-statistics.service';
import { ResponseSessionStatisticsDto } from '../dtos/session-statistics.dto';

@ApiTags('statistics')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@Controller({
  version: '1',
  path: '/statistics',
})
export class StatisticsController {
  constructor(
    private readonly sessionStatisticsService: SessionStatisticsService,
  ) {}

  @Get('/sessions')
  async getSessionStatistics(
    @Req() req: AdvancedRequest,
    @Query('sessionType') sessionType?: SessionType,
  ): Promise<ResponseSessionStatisticsDto> {
    return this.sessionStatisticsService.getSessionStatistics(
      req.user?.sub,
      sessionType,
    );
  }
}
