import type { AxiosInstance } from "axios";
import { createRoleResource as createBaseRoleResource } from "@softsurgery/um";
import type {
  CreateRoleDto,
  ResponseRoleDto,
  UpdateRoleDto,
} from "@softsurgery/um";
import type { Paginated, QueryParams } from "@softsurgery/x-materials";

export function createRoleResource(http: AxiosInstance) {
  return createBaseRoleResource<
    ResponseRoleDto,
    CreateRoleDto,
    UpdateRoleDto,
    Paginated<ResponseRoleDto>,
    QueryParams
  >(http);
}

export type RoleResource = ReturnType<typeof createRoleResource>;
