import type { StorageFolderVariantDefinition } from '@softsurgery/nsa-storage/constants/storage-systematics.registry';

export const STORAGE_SYSTEMATICS = {
  APPLICATION_LOGO: 'application-logo',
  FOLDER_MESSAGE_UPLOADS: 'message-uploads',
  PERMISSION_EVALUATION_CONFIG: 'permission-evaluation-config',
} as const;

export const STORAGE_FOLDER_SYSTEMATICS = {
  SYSTEM_RESOURCES: 'system-resources',
  USERS: 'users',
  USER_PICTURES: 'user-pictures',
  USER_COVERS: 'user-covers',
  USER_UPLOADS: 'user-uploads',
  MESSAGE_UPLOADS: 'message-uploads',
} as const;

export type StorageFolderSystematicName =
  (typeof STORAGE_FOLDER_SYSTEMATICS)[keyof typeof STORAGE_FOLDER_SYSTEMATICS];

export const STORAGE_FOLDER_VARIANTS: readonly StorageFolderVariantDefinition[] =
  [
    {
      name: 'System Resources',
      systematicName: STORAGE_FOLDER_SYSTEMATICS.SYSTEM_RESOURCES,
    },
    {
      name: 'Users',
      systematicName: STORAGE_FOLDER_SYSTEMATICS.USERS,
    },
    {
      name: 'Profile Pictures',
      systematicName: STORAGE_FOLDER_SYSTEMATICS.USER_PICTURES,
      parentSystematicName: STORAGE_FOLDER_SYSTEMATICS.USERS,
    },
    {
      name: 'Cover Images',
      systematicName: STORAGE_FOLDER_SYSTEMATICS.USER_COVERS,
      parentSystematicName: STORAGE_FOLDER_SYSTEMATICS.USERS,
    },
    {
      name: 'User Uploads',
      systematicName: STORAGE_FOLDER_SYSTEMATICS.USER_UPLOADS,
      parentSystematicName: STORAGE_FOLDER_SYSTEMATICS.USERS,
    },
    {
      name: 'Message Uploads',
      systematicName: STORAGE_FOLDER_SYSTEMATICS.MESSAGE_UPLOADS,
    },
  ];
