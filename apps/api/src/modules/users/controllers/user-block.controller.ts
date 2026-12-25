import {
  ClassSerializerInterceptor,
  Controller,
  Param,
  Post,
  Request,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LogInterceptor } from '@softsurgery/nsa-logger/decorators/logger.interceptor';
import { UserBlockService } from '../services/user-block.service';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { toDto } from '@softsurgery/nsa-database';
import { ResponseUserBlockDto } from '../dtos/user-block/response-user-block.dto';
import { ConversationService } from '@softsurgery/nsa-chat/services/conversation.service';
import { ChatGateway } from '@softsurgery/nsa-chat/gateways/chat.gateway';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';

@ApiTags('user-block')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@UseInterceptors(LogInterceptor)
@Controller({
  version: '1',
  path: '/user-block',
})
export class UserBlockController {
  constructor(
    private readonly userBlockService: UserBlockService,
    private readonly conversationService: ConversationService,
    private readonly chatGateway: ChatGateway,
  ) {}

  @Post('/:id')
  async block(
    @Param('id') id: string,
    @Request() req: AdvancedRequest,
  ): Promise<ResponseUserBlockDto> {
    if (!req?.user?.sub) {
      throw new Error('User not authenticated');
    }

    const userId = req.user.sub;
    const block = await this.userBlockService.blockUser(userId, id);
    await this.conversationService.removeSharedConversations(userId, id);
    await this.chatGateway.emitUnreadCountUpdate(userId);
    return toDto(ResponseUserBlockDto, block);
  }
}
