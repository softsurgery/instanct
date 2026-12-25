import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LogInterceptor } from '@softsurgery/nsa-logger/decorators/logger.interceptor';
import { EducationService } from '../services/education.service';
import { toDto, toDtoArray } from '@softsurgery/nsa-database';
import { LogEvent } from '@softsurgery/nsa-logger/decorators/log-event.decorator';
import { EventType } from 'src/app/enums/event-type.enum';
import { AdvancedRequest } from '@softsurgery/nsa-helpers/http';
import { ResponseEducationDto } from '../dtos/education/response-education.dto';
import { CreateEducationDto } from '../dtos/education/create-education.dto';
import { UpdateEducationDto } from '../dtos/education/update-education.dto';
import { BasicRoles } from '@softsurgery/nsa-um/enums/basic-roles.enum';
import {
  AllowSelf,
  Roles,
} from '@softsurgery/nsa-auth/utils/permissions-strategy';
import { assertOwnerOrAdmin } from '@softsurgery/nsa-auth/utils/ownership';

@ApiTags('education')
@ApiBearerAuth('access_token')
@Roles(BasicRoles.Admin, BasicRoles.User)
@UseInterceptors(ClassSerializerInterceptor)
@UseInterceptors(LogInterceptor)
@Controller({
  version: '1',
  path: '/education',
})
export class EducationController {
  constructor(private readonly educationService: EducationService) {}

  @Get('/user/:id')
  async findAllByUser(
    @Param('id') id: string,
  ): Promise<ResponseEducationDto[]> {
    return toDtoArray(
      ResponseEducationDto,
      await this.educationService.findByUser(id),
    );
  }

  @Post('/user/:id')
  @Roles(BasicRoles.Admin)
  @AllowSelf({ param: 'id', source: 'params' })
  @LogEvent(EventType.USER_ADD_EDUCATION)
  async addEducation(
    @Param('id') id: string,
    @Body() createEducationDto: CreateEducationDto,
    @Req() request: AdvancedRequest,
  ): Promise<ResponseEducationDto> {
    const education = await this.educationService.addEducation(
      id,
      createEducationDto,
    );
    request.logInfo = {
      educationId: education.id,
      title: education.title,
    };
    return toDto(ResponseEducationDto, education);
  }

  @Put(':id')
  @LogEvent(EventType.USER_UPDATE_EDUCATION)
  async updateEducation(
    @Param('id') id: number,
    @Body() updateEducationDto: UpdateEducationDto,
    @Req() request: AdvancedRequest,
  ): Promise<ResponseEducationDto> {
    const existing = await this.educationService.findOneById(id);
    if (existing) {
      assertOwnerOrAdmin(request, existing.userId);
    }
    const education = await this.educationService.updateEducation(
      id,
      updateEducationDto,
    );
    request.logInfo = {
      educationId: education.id,
      title: education.title,
    };
    return toDto(ResponseEducationDto, education);
  }

  @Delete(':id')
  @LogEvent(EventType.USER_DELETE_EDUCATION)
  async deleteEducation(
    @Param('id') id: number,
    @Req() request: AdvancedRequest,
  ): Promise<ResponseEducationDto | null> {
    const existing = await this.educationService.findOneById(id);
    if (existing) {
      assertOwnerOrAdmin(request, existing.userId);
    }
    const education = await this.educationService.deleteEducation(id);
    request.logInfo = {
      educationId: id,
      title: education?.title,
    };
    return toDto(ResponseEducationDto, education);
  }
}
