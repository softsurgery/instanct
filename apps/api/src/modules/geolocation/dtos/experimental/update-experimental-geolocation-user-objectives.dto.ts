import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt } from 'class-validator';

export class UpdateExperimentalGeolocationUserObjectivesDto {
  @ApiProperty({
    description: 'Objective IDs to assign to the user experimental session',
    type: [Number],
  })
  @IsArray()
  @IsInt({ each: true })
  objectives: number[];
}
