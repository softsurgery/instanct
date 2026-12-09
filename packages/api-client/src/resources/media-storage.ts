import type { AxiosInstance } from "axios";
import {
  buildViewQueryString,
  createMediaStorageResource as createBaseMediaStorageResource,
  type MediaStorageViewOptions,
} from "@softsurgery/storage-consumer/web";

export { buildViewQueryString, type MediaStorageViewOptions };

export function createMediaStorageResource(http: AxiosInstance) {
  return createBaseMediaStorageResource(http);
}

export type MediaStorageResource = ReturnType<
  typeof createMediaStorageResource
>;
