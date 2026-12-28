import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { ResponseUserDto } from 'src/modules/users/dtos/user/response-user.dto';
import { ResponseRequestDto } from 'src/modules/requests/dtos/response-request.dto';
import { SessionTimelineEventKind } from '../enums/session-timeline-event-kind.enum';

export class ResponseSessionTimelineEntryDto {
  @ApiProperty({ type: String })
  @Expose()
  id: string;

  @ApiProperty({ enum: SessionTimelineEventKind })
  @Expose()
  kind: SessionTimelineEventKind;

  @ApiProperty({ type: Date })
  @Expose()
  timestamp: Date;

  @ApiProperty({ type: () => ResponseUserDto, required: false })
  @Expose()
  @Type(() => ResponseUserDto)
  user?: ResponseUserDto;

  @ApiProperty({ type: () => ResponseRequestDto, required: false })
  @Expose()
  @Type(() => ResponseRequestDto)
  request?: ResponseRequestDto;
}
