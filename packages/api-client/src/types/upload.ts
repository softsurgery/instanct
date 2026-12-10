import type { DatabaseEntity } from "@softsurgery/x-materials";

export interface PrivilegedFile {
  file: File;
  isPublic: boolean;
}

export interface Upload extends DatabaseEntity {
  id: number;
  slug: string;
  filename: string;
  relativePath: string;
  mimetype: string;
  size: number;
  isTemporary?: boolean;
  isPrivate?: boolean;
  folderId?: number;
}
