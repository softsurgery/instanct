import {
  Controller,
  Post,
  Delete,
  Param,
  Get,
  UseInterceptors,
  ClassSerializerInterceptor,
  Request,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FollowService } from '../services/follow.service';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { EventType } from 'src/app/enums/event-type.enum';
import { LogEvent } from '@softsurgery/nsa-logger/decorators/log-event.decorator';
import { identifyUser } from '@softsurgery/nsa-um/utils/identify-user';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';

@ApiTags('follow')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@Controller({
  version: '1',
  path: '/follow',
})
export class FollowController {
  constructor(private readonly followService: FollowService) {}

  @Post(':id/follow')
  @LogEvent(EventType.USER_FOLLOW)
  async follow(@Param('id') targetId: string, @Request() req: AdvancedRequest) {
    const result = await this.followService.follow(targetId, req.user?.sub);
    req.logInfo = {
      targetUserId: targetId,
      followerName: identifyUser(result.follower),
      followedName: identifyUser(result.following),
    };
    return result;
  }

  @Delete(':id/unfollow')
  @LogEvent(EventType.USER_UNFOLLOW)
  async unfollow(
    @Param('id') targetId: string,
    @Request() req: AdvancedRequest,
  ) {
    const result = await this.followService.unfollow(targetId, req.user?.sub);
    req.logInfo = {
      targetUserId: targetId,
      followerName: identifyUser(result.follower),
      followedName: identifyUser(result.following),
    };
    return result;
  }

  @Get(':id/followers')
  getFollowers(@Param('id') id: string, @Request() req: AdvancedRequest) {
    return this.followService.getFollowers(id, req.user?.sub);
  }

  @Get(':id/following')
  getFollowing(@Param('id') id: string, @Request() req: AdvancedRequest) {
    return this.followService.getFollowing(id, req.user?.sub);
  }

  @Get(':id/data-count')
  getDataCount(@Param('id') userId: string) {
    return this.followService.getDataCount(userId);
  }

  @Get(':id/is-following')
  isFollowing(@Param('id') targetId: string, @Request() req: AdvancedRequest) {
    req.logInfo = { id: req.user?.sub, targetId };
    return this.followService.isFollowing(targetId, req.user?.sub);
  }
}
