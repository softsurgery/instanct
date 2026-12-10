import type { AxiosInstance } from "axios";
import { createTemplateResource as createBaseTemplateResource } from "@softsurgery/template/template-resource";
import type { ResponseTemplateDto } from "../types";
import type { CreateTemplateDto, UpdateTemplateDto } from "@softsurgery/template";
import type { Paginated, QueryParams } from "@softsurgery/x-materials";

export function createTemplateResource(http: AxiosInstance) {
  return createBaseTemplateResource<
    ResponseTemplateDto,
    CreateTemplateDto,
    UpdateTemplateDto,
    Paginated<ResponseTemplateDto>,
    QueryParams
  >(http);
}

export type TemplateResource = ReturnType<typeof createTemplateResource>;
