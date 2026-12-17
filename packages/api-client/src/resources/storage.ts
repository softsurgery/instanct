import type { AxiosInstance } from "axios";
import { createUploadResource as createBaseUploadResource } from "@softsurgery/storage-consumer/web/lib";
import type {
  ReactNativeUploadFile,
  Upload,
  UploadFileInput,
} from "@softsurgery/storage-consumer";
import type { Paginated, QueryParams, ServerResponse } from "@softsurgery/x-materials";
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
