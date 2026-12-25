import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  UseInterceptors,
} from '@nestjs/common';
import { AppService } from './app.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Public } from '@softsurgery/nsa-auth/utils/public-strategy';
import { Roles } from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';

@Controller('app')
@ApiBearerAuth('access_token')
@UseInterceptors(ClassSerializerInterceptor)
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get('health')
  getHealth() {
    return this.appService.getHealth();
  }

  @Public()
  @Get('version')
  getVersion() {
    return this.appService.getVersion();
  }

  @Roles(BasicRoles.Admin)
  @Get('storage')
  getStorageType() {
    return this.appService.getStorageType();
  }

  // @Public()
  // @Get('sentry')
  // getSentry() {
  //   throw new Error('Test error');
  // }
}
