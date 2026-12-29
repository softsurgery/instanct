import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class ResponseSessionStatisticsDto {
  @ApiProperty()
  @Expose()
  total: number;

  @ApiProperty()
  @Expose()
  completed: number;

  @ApiProperty()
  @Expose()
  totalDurationMs: number;
}
