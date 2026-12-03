import { ApiProperty } from '@nestjs/swagger';
import { UserUploadEntity } from '../../entities/user-upload.entity';
import { UpdateAbstractUserDto } from '@softsurgery/nsa-um/dtos/abstract-user/update-abstract-user.dto';
import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { Gender } from '@softsurgery/nsa-um/enums/gender.enum';

export class UpdateUserDto extends UpdateAbstractUserDto {
  @ApiProperty({ type: String, required: false })
  @IsString()
  @IsOptional()
  declare roleId?: string;

  @ApiProperty({ type: String })
  @IsString()
  @IsOptional()
  bio?: string;

  @ApiProperty({ type: String, enum: Gender, example: Gender.Male })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender;

  @ApiProperty({ type: String, nullable: true })
  @IsString()
  @IsOptional()
  website?: string;

  @ApiProperty({ type: String, nullable: true })
  @IsString()
  @IsOptional()
  linkedin?: string;

  @ApiProperty({ type: Number })
  @IsNumber()
  @IsOptional()
  pictureId?: number;

  @ApiProperty({ isArray: true, description: 'ID of uploaded file' })
  @IsArray()
  @IsOptional()
  declare uploads?: Pick<UserUploadEntity, 'id' | 'order' | 'uploadId'>[];
}
