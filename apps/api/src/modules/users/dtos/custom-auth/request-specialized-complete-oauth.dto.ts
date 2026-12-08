import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNumber, IsOptional } from 'class-validator';
import { RequestClientCompleteOAuthDto } from '@softsurgery/nsa-auth/dtos/client/request-client-complete-oauth.dto';

export class RequestSpecializedCompleteOAuthDto extends RequestClientCompleteOAuthDto {
  @ApiProperty({ required: false, type: [Number] })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  industries?: number[];
}
