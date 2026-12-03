import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { CreateAbstractUserDto } from '@softsurgery/nsa-um/dtos/abstract-user/create-abstract-user.dto';
import { Gender } from '@softsurgery/nsa-um/enums/gender.enum';
import { UserUploadEntity } from '../../entities/user-upload.entity';

export class CreateUserDto extends CreateAbstractUserDto {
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

  @ApiProperty({ type: Boolean, example: false })
  @IsBoolean()
  @IsOptional()
  isPrivate?: boolean;

  @ApiProperty({ type: Number })
  @IsNumber()
  @IsOptional()
  pictureId?: number;

  @ApiProperty({ isArray: true, description: 'ID of uploaded file' })
  @IsArray()
  uploads?: Pick<UserUploadEntity, 'uploadId'>[];
}
