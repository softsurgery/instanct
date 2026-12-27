import { Injectable } from '@nestjs/common';
import { Readable } from 'stream';
import type {
  PermissionEvaluationStorageAdapter as IPermissionEvaluationStorageAdapter,
  PermissionEvaluationStorageFileMeta,
} from '@softsurgery/nsa-um/interfaces/permission-evaluation.interface';
import { StorageService } from '@softsurgery/nsa-storage/services/storage.service';
import { StorageFolderVariantService } from '@softsurgery/nsa-storage/services/storage-folder-variant.service';
import type { StorageEntity } from '@softsurgery/nsa-storage/entities/storage.entity';
import {
  STORAGE_FOLDER_SYSTEMATICS,
  STORAGE_SYSTEMATICS,
} from '@/app/constants/storage-systematics.constants';

@Injectable()
export class PermissionEvaluationStorageAdapter implements IPermissionEvaluationStorageAdapter {
  readonly systematicName = STORAGE_SYSTEMATICS.PERMISSION_EVALUATION_CONFIG;

  constructor(
    private readonly storageService: StorageService,
    private readonly storageFolderVariantService: StorageFolderVariantService,
  ) {}

  private toMeta(entity: StorageEntity): PermissionEvaluationStorageFileMeta {
    return {
      id: entity.id,
      slug: entity.slug,
      filename: entity.filename,
      size: entity.size,
      updatedAt: entity.updatedAt,
    };
  }

  async findCurrent(): Promise<PermissionEvaluationStorageFileMeta | null> {
    const existing = await this.storageService.findBySystematicName(
      this.systematicName,
    );
    return existing ? this.toMeta(existing) : null;
  }

  loadStream(slug: string): Promise<Readable> {
    return this.storageService.loadResource(slug);
  }

  async save(
    buffer: Buffer,
    filename: string,
  ): Promise<PermissionEvaluationStorageFileMeta> {
    const file: Express.Multer.File = {
      fieldname: 'file',
      originalname: filename,
      encoding: '7bit',
      mimetype: 'application/json',
      size: buffer.length,
      buffer,
      destination: '',
      filename,
      path: '',
      stream: Readable.from(buffer),
    };

    const upload = await this.storageService.store(
      file,
      false,
      true,
      this.systematicName,
    );
    await this.storageFolderVariantService.confirmAndAssign(
      upload.id,
      STORAGE_FOLDER_SYSTEMATICS.SYSTEM_RESOURCES,
    );

    return this.toMeta(upload);
  }

  async remove(id: number): Promise<void> {
    await this.storageService.delete(id);
  }
}
