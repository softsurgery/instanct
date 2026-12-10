import type { AxiosInstance } from "axios";
import { createSessionResource as createBaseSessionResource } from "@softsurgery/x-materials";
import type {
  CreateSessionDto,
  Paginated,
  QueryParams,
  ResponseSessionDto,
  UpdateSessionDto,
} from "../types";

export function createSessionResource(http: AxiosInstance) {
  return createBaseSessionResource<
    ResponseSessionDto,
    CreateSessionDto,
    UpdateSessionDto,
    Paginated<ResponseSessionDto>,
    QueryParams
  >(http);
}

export type SessionResource = ReturnType<typeof createSessionResource>;
