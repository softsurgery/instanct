import {
  Body,
  Controller,
  Post,
  Request,
  UseInterceptors,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LogEvent } from '@softsurgery/nsa-logger/decorators/log-event.decorator';
import { EventType } from 'src/app/enums/event-type.enum';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { LogInterceptor } from '@softsurgery/nsa-logger/decorators/logger.interceptor';
import { NotificationInterceptor } from '@softsurgery/nsa-notifications/decorators/notification.interceptor';
import { identifyUser } from '@softsurgery/nsa-um/utils/identify-user';
import { RequestClientSpecializedSignUpDto } from '../dtos/custom-auth/request-client-specialized-signup.dto';
import { RequestSpecializedCompleteOAuthDto } from '../dtos/custom-auth/request-specialized-complete-oauth.dto';
import { Public } from '@softsurgery/nsa-auth/utils/public-strategy';
import { CustomAuthService } from '../services/custom-auth.service';
import { UserConnectionHistoryService } from '@softsurgery/nsa-auth/services/user-connection-history.service';
import { getSigninMetadata } from '@softsurgery/nsa-auth/utils/signin-metadata';
import { AbstractUserEntity } from '@softsurgery/nsa-um/entities/abstract-user.entity';

@ApiTags('client-custom-auth')
@Controller({ version: '1', path: '/client-custom-auth' })
@UseInterceptors(LogInterceptor)
@UseInterceptors(NotificationInterceptor)
export class ClientCustomAuthController {
  constructor(
    private customAuthService: CustomAuthService,
    private userConnectionHistoryService: UserConnectionHistoryService,
  ) {}

  @Public()
  @Post('sign-up')
  @ApiOperation({
    summary: 'Register a new specialized client user',
    description:
      'Create a new specialized client user account with username, email, password, industries, and picture.',
  })
  @ApiResponse({
    status: 201,
    description: 'User successfully registered.',
    type: RequestClientSpecializedSignUpDto,
  })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @LogEvent(EventType.CLIENT_SIGNUP)
  async register(
    @Body() registerDto: RequestClientSpecializedSignUpDto,
    @Request() req: AdvancedRequest,
  ) {
    const response = await this.customAuthService.extendedSignup(registerDto);
    req.logInfo = {
      clientName: identifyUser(response),
    };
    return response;
  }

  @Public()
  @Post('oauth/complete')
  @ApiOperation({
    summary: 'Complete deferred OAuth SSO sign-up with industries',
    description:
      'Creates a new specialized client user from a pending SSO token and assigns industries.',
  })
  @LogEvent(EventType.CLIENT_SIGNIN)
  async completeOAuth(
    @Body() completeDto: RequestSpecializedCompleteOAuthDto,
    @Request() req: AdvancedRequest,
  ) {
    const result =
      await this.customAuthService.extendedCompleteOAuth(completeDto);
    if (result.user?.id) {
      const meta = await getSigninMetadata(req, completeDto);
      await this.userConnectionHistoryService.registerConnection({
        userId: result.user.id,
        fingerprint: meta.fingerprint,
        deviceName: meta.device,
        os: meta.os,
        source: 'signin',
        ipAddress: meta.ip,
        latitude: meta.latitude,
        longitude: meta.longitude,
        location: meta.location,
      });
      req.logInfo = {
        clientName: identifyUser(result.user as AbstractUserEntity),
      };
    }
    return result;
  }
}
