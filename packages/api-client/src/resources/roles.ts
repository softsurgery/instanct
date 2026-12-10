import type { AxiosInstance } from "axios";
import { createRoleResource as createBaseRoleResource } from "@softsurgery/um";
import type {
  CreateRoleDto,
  Paginated,
  QueryParams,
  ResponseRoleDto,
  UpdateRoleDto,
} from "../types";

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
