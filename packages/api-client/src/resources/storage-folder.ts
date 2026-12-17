import type { AxiosInstance } from "axios";
import { createStorageFolderResource as createBaseStorageFolderResource } from "@softsurgery/storage-consumer/web/lib";
import type { StorageFolder, Upload } from "@softsurgery/storage-consumer";

export function createStorageFolderResource(http: AxiosInstance) {
  return createBaseStorageFolderResource<StorageFolder, Upload>(http);
}

export type StorageFolderResource = ReturnType<
  typeof createStorageFolderResource
>;
