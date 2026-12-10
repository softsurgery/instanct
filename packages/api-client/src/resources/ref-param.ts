import type { AxiosInstance } from "axios";
import { createRefParamResource as createBaseRefParamResource } from "@softsurgery/x-materials";
import type { CreateRefParamDto, Paginated, QueryParams, ResponseRefParamDto, UpdateRefParamDto } from "@softsurgery/x-materials";

export function createRefParamResource(http: AxiosInstance) {
  return createBaseRefParamResource<
    ResponseRefParamDto,
    CreateRefParamDto,
    UpdateRefParamDto,
    Paginated<ResponseRefParamDto>,
    QueryParams
  >(http);
}

export type RefParamResource = ReturnType<typeof createRefParamResource>;
