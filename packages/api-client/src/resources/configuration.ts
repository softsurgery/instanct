import type { AxiosInstance } from "axios";
import { createConfigurationResource as createBaseConfigurationResource } from "@softsurgery/x-materials";
import type { ResponseConfigurationNamespaceDto } from "../types";
import type { UpdateConfigurationParameterDto } from "@softsurgery/x-materials";

export function createConfigurationResource(http: AxiosInstance) {
  return createBaseConfigurationResource<
    ResponseConfigurationNamespaceDto,
    UpdateConfigurationParameterDto
  >(http);
}

export type ConfigurationResource = ReturnType<
  typeof createConfigurationResource
>;
