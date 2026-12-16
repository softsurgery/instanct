import { Injectable, Logger } from '@nestjs/common';
import { Command } from 'nestjs-command';
import { DataSource } from 'typeorm';
import { STORAGE_FOLDER_SYSTEMATICS } from '@/app/constants/storage-systematics.constants';
import { StorageFolderVariantService } from '@softsurgery/nsa-storage/services/storage-folder-variant.service';

@Injectable()
export class SyncStorageFoldersCommand {
  private readonly logger = new Logger(SyncStorageFoldersCommand.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly storageFolderVariantService: StorageFolderVariantService,
  ) {}

  @Command({
    command: 'schema:sync-storage-folders',
    describe:
      'Synchronizes storage_folder schema in dev, seeds folder variants, and assigns existing uploads to folders',
  })
  async sync() {
    this.logger.log('Starting storage folders synchronization...');

    // Ensure schema is synchronized if running against a dev database before app boot
    await this.dataSource.synchronize(false);
    this.logger.log('Database schema synchronized.');

    const folders = await this.storageFolderVariantService.ensureVariants();
    this.logger.log(`Ensured ${folders.size} storage folder variants.`);

    const assignments: Array<{
      label: string;
      folderSystematic: keyof typeof STORAGE_FOLDER_SYSTEMATICS;
      sql: string;
    }> = [
      {
        label: 'system resources',
        folderSystematic: 'SYSTEM_RESOURCES',
        sql: `
          UPDATE \`storage\`
          SET \`folderId\` = ?
          WHERE \`folderId\` IS NULL
            AND \`systematicName\` IS NOT NULL
        `,
      },
      {
        label: 'user profile pictures',
        folderSystematic: 'USER_PICTURES',
        sql: `
          UPDATE \`storage\` s
          INNER JOIN \`users\` u ON u.\`pictureId\` = s.\`id\`
          SET s.\`folderId\` = ?
          WHERE s.\`folderId\` IS NULL
        `,
      },
      {
        label: 'user cover images',
        folderSystematic: 'USER_COVERS',
        sql: `
          UPDATE \`storage\` s
          INNER JOIN \`users\` u ON u.\`coverId\` = s.\`id\`
          SET s.\`folderId\` = ?
          WHERE s.\`folderId\` IS NULL
        `,
      },
      {
        label: 'user uploads',
        folderSystematic: 'USER_UPLOADS',
        sql: `
          UPDATE \`storage\` s
          INNER JOIN \`user_uploads\` uu ON uu.\`uploadId\` = s.\`id\`
          SET s.\`folderId\` = ?
          WHERE s.\`folderId\` IS NULL
        `,
      },
      {
        label: 'message uploads',
        folderSystematic: 'MESSAGE_UPLOADS',
        sql: `
          UPDATE \`storage\` s
          INNER JOIN \`message_uploads\` mu ON mu.\`uploadId\` = s.\`id\`
          SET s.\`folderId\` = ?
          WHERE s.\`folderId\` IS NULL
        `,
      },
    ];

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      for (const assignment of assignments) {
        const systematicName =
          STORAGE_FOLDER_SYSTEMATICS[assignment.folderSystematic];
        const folder = folders.get(systematicName);
        if (!folder) continue;

        const result = (await queryRunner.query(assignment.sql, [
          folder.id,
        ])) as { affectedRows?: number };
        const movedCount = result?.affectedRows ?? 0;
        this.logger.log(
          `Assigned ${movedCount} ${assignment.label} to folder "${folder.name}" (${systematicName}, id=${folder.id}).`,
        );
      }

      await queryRunner.commitTransaction();
      this.logger.log('Successfully synchronized storage folders and uploads.');
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Failed to synchronize storage folders', error);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
