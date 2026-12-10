import type { AxiosInstance } from "axios";
import { createPermissionResource as createBasePermissionResource } from "@softsurgery/um";
import type { Paginated, QueryParams } from "@softsurgery/x-materials";
import type { ResponsePermissionDto } from "@softsurgery/um";

export function createPermissionResource(http: AxiosInstance) {
  return createBasePermissionResource<
    ResponsePermissionDto,
    Paginated<ResponsePermissionDto>,
    QueryParams
  >(http);
}

export type PermissionResource = ReturnType<typeof createPermissionResource>;
