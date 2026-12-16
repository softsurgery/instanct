import { Command } from 'nestjs-command';
import { Injectable } from '@nestjs/common';
import { StorageService } from '@softsurgery/nsa-storage/services/storage.service';
import * as fs from 'fs';
import * as path from 'path';
import {
  STORAGE_FOLDER_SYSTEMATICS,
  STORAGE_SYSTEMATICS,
} from '@/app/constants/storage-systematics.constants';
import { StorageFolderVariantService } from '@softsurgery/nsa-storage/services/storage-folder-variant.service';

@Injectable()
export class PublicResourceSeedCommand {
  constructor(
    private readonly storageService: StorageService,
    private readonly storageFolderVariantService: StorageFolderVariantService,
  ) {}

  @Command({
    command: 'seed:public-resource',
    describe: 'seed public resources like logo',
  })
  async seed() {
    const start = new Date();
    console.log('🚀 Starting seeding of public resources...');
    //=============================================================================================

    const resources = [
      {
        filename: 'logo.png',
        path: path.join(__dirname, '..', 'assets', 'images', 'logo.png'),
        mimetype: 'image/png',
      },
    ];

    for (const resource of resources) {
      if (fs.existsSync(resource.path)) {
        const existing = await this.storageService.findBySystematicName(
          STORAGE_SYSTEMATICS.APPLICATION_LOGO,
        );

        if (!existing) {
          const buffer = fs.readFileSync(resource.path);
          const file = {
            fieldname: 'file',
            originalname: resource.filename,
            encoding: '7bit',
            mimetype: resource.mimetype,
            size: buffer.length,
            buffer: buffer,
            destination: '',
            filename: resource.filename,
            path: resource.path,
            stream: null as unknown as NodeJS.ReadableStream,
          } as Express.Multer.File;

          const upload = await this.storageService.store(
            file,
            false,
            false,
            STORAGE_SYSTEMATICS.APPLICATION_LOGO,
          );
          await this.storageFolderVariantService.confirmAndAssign(
            upload.id,
            STORAGE_FOLDER_SYSTEMATICS.SYSTEM_RESOURCES,
          );
          console.log(
            `✅ Uploaded ${resource.filename} with slug: ${upload.slug}`,
          );
        } else {
          if (!existing.folderId) {
            await this.storageFolderVariantService.confirmAndAssign(
              existing.id,
              STORAGE_FOLDER_SYSTEMATICS.SYSTEM_RESOURCES,
            );
          }
          console.log(`ℹ️ ${resource.filename} is already seeded.`);
        }
      } else {
        console.log(`❌ ${resource.filename} not found at ${resource.path}`);
      }
    }

    //=============================================================================================
    const end = new Date();
    console.log(
      `✅ Seeding completed in ${end.getTime() - start.getTime()}ms ⏱️`,
    );
  }
}
