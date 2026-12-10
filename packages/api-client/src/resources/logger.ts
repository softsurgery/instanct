import type { AxiosInstance } from "axios";
import { createLoggerResource as createBaseLoggerResource } from "@softsurgery/x-materials";
import type { Paginated, QueryParams, ResponseLogDto } from "../types";

export function createLoggerResource(http: AxiosInstance) {
  return createBaseLoggerResource<
    ResponseLogDto,
    Paginated<ResponseLogDto>,
    QueryParams
  >(http);
}

export type LoggerResource = ReturnType<typeof createLoggerResource>;
