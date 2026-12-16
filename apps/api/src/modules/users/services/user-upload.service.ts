import { Transactional } from '@nestjs-cls/transactional';
import { Injectable } from '@nestjs/common';
import { UserUploadEntity } from '../entities/user-upload.entity';
import { CreateUserUploadDto } from '../dtos/user-upload/create-user-upload.dto';
import { AbstractCrudService } from '@softsurgery/nsa-database';
import { UserUploadRepository } from '../repositories/user-upload.repository';
import { StorageFolderVariantService } from '@softsurgery/nsa-storage/services/storage-folder-variant.service';
import { STORAGE_FOLDER_SYSTEMATICS } from '@/app/constants/storage-systematics.constants';

@Injectable()
export class UserUploadService extends AbstractCrudService<UserUploadEntity> {
  constructor(
    private readonly userUploadRepository: UserUploadRepository,
    private readonly storageFolderVariantService: StorageFolderVariantService,
  ) {
    super(userUploadRepository);
  }

  @Transactional()
  async save(createProfileUploadDto: CreateUserUploadDto) {
    if (createProfileUploadDto.uploadId) {
      await this.storageFolderVariantService.confirmAndAssign(
        createProfileUploadDto.uploadId,
        STORAGE_FOLDER_SYSTEMATICS.USER_UPLOADS,
      );
    }
    return this.userUploadRepository.save(createProfileUploadDto);
  }

  @Transactional()
  async saveMany(createProfileUploadDto: CreateUserUploadDto[]) {
    await this.storageFolderVariantService.confirmAndAssignMany(
      createProfileUploadDto.map((dto) => dto.uploadId),
      STORAGE_FOLDER_SYSTEMATICS.USER_UPLOADS,
    );
    return this.userUploadRepository.saveMany(createProfileUploadDto);
  }
}
