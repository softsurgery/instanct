import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { ResponseSessionDto } from '@softsurgery/nsa-sessions/dtos/response-session.dto';

export class ResponseAppSessionDto extends ResponseSessionDto {
  @ApiProperty({ type: String, required: false, nullable: true })
  @Expose()
  title?: string;

  @ApiProperty({ type: Number, required: false, nullable: true })
  @Expose()
  latitude?: number;

  @ApiProperty({ type: Number, required: false, nullable: true })
  @Expose()
  longitude?: number;
}
