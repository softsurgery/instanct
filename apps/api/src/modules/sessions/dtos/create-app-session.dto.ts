import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CreateSessionDto } from '@softsurgery/nsa-sessions/dtos/create-session.dto';

export class CreateAppSessionDto extends CreateSessionDto {
  @ApiProperty({ type: String, required: false, nullable: true })
  @IsString()
  @MaxLength(255)
  @IsOptional()
  title?: string;

  @ApiProperty({ type: Number, required: false, nullable: true })
  @IsNumber()
  @Min(-90)
  @Max(90)
  @IsOptional()
  latitude?: number;

  @ApiProperty({ type: Number, required: false, nullable: true })
  @IsNumber()
  @Min(-180)
  @Max(180)
  @IsOptional()
  longitude?: number;
}
