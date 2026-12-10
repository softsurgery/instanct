import type { AxiosInstance } from "axios";
import { createContentPageResource as createBaseContentPageResource } from "@softsurgery/x-materials";
import type {
  CreateContentPageDto,
  Paginated,
  QueryParams,
  ResponseContentPageDto,
  UpdateContentPageDto,
} from "../types";

export function createContentPageResource(http: AxiosInstance) {
  return createBaseContentPageResource<
    ResponseContentPageDto,
    CreateContentPageDto,
    UpdateContentPageDto,
    Paginated<ResponseContentPageDto>,
    QueryParams
  >(http);
}

export type ContentPageResource = ReturnType<typeof createContentPageResource>;
