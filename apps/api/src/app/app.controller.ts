import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  UseInterceptors,
} from '@nestjs/common';
import { AppService } from './app.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Public } from '@softsurgery/nsa-auth/utils/public-strategy';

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
