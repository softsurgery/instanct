import type { AxiosInstance } from "axios";
import { createTemplateResource as createBaseTemplateResource } from "@softsurgery/template";
import type {
  CreateTemplateDto,
  Paginated,
  QueryParams,
  ResponseTemplateDto,
  UpdateTemplateDto,
} from "../types";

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
