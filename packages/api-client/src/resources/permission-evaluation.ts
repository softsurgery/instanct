import type { AxiosInstance } from "axios";
import { createPermissionEvaluationResource as createBasePermissionEvaluationResource } from "@softsurgery/um";

export type {
  PermissionEvaluationConfigResponse,
  PermissionEvaluationEndpoint,
  PermissionEvaluationExpectedAuth,
  PermissionEvaluationFileSchema,
  PermissionEvaluationHttpMethod,
} from "@softsurgery/um";

export function createPermissionEvaluationResource(http: AxiosInstance) {
  return createBasePermissionEvaluationResource(http);
}

export type PermissionEvaluationResource = ReturnType<
  typeof createPermissionEvaluationResource
>;
