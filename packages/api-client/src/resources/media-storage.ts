import type { AxiosInstance } from "axios";
import { createMediaStorageResource as createBaseMediaStorageResource } from "@softsurgery/storage-consumer/web/lib";
import {
  buildViewQueryString,
  type MediaStorageViewOptions,
} from "@softsurgery/storage-consumer";

export { buildViewQueryString, type MediaStorageViewOptions };

export function createMediaStorageResource(http: AxiosInstance) {
  return createBaseMediaStorageResource(http);
}

export type MediaStorageResource = ReturnType<
  typeof createMediaStorageResource
>;
