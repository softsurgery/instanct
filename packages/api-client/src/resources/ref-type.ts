import type { AxiosInstance } from "axios";
import { createRefTypeResource as createBaseRefTypeResource } from "@softsurgery/x-materials";
import type { CreateRefTypeDto, Paginated, QueryParams, ResponseRefTypeDto, UpdateRefTypeDto } from "@softsurgery/x-materials";

export function createRefTypeResource(http: AxiosInstance) {
  return createBaseRefTypeResource<
    ResponseRefTypeDto,
    CreateRefTypeDto,
    UpdateRefTypeDto,
    Paginated<ResponseRefTypeDto>,
    QueryParams
  >(http);
}

export type RefTypeResource = ReturnType<typeof createRefTypeResource>;
