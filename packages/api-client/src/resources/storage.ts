import type { AxiosInstance } from "axios";
import {
  createUploadResource as createBaseUploadResource,
  type ReactNativeUploadFile,
  type UploadFileInput,
} from "@softsurgery/storage-consumer/web";
import type {
  Paginated,
  QueryParams,
  ServerResponse,
  Upload,
} from "../types";
import { listParams } from "@softsurgery/lib";

export type { ReactNativeUploadFile, UploadFileInput };

export function createUploadResource(http: AxiosInstance) {
  return createBaseUploadResource<
    Upload,
    Paginated<Upload>,
    ServerResponse<Upload>,
    QueryParams
  >(http, {
    mapListParams: listParams,
  });
}

export type UploadResource = ReturnType<typeof createUploadResource>;
