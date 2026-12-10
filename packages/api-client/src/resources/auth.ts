import type { AxiosInstance } from "axios";
import { createAuthResource as createBaseAuthResource } from "@softsurgery/x-materials";
import type {
  OAuthPayload,
  RequestResetTokenDto,
  ResponseResetTokenDto,
  ResponseSigninDto,
  SigninPayload,
} from "../types";

export function createAuthResource(http: AxiosInstance) {
  return createBaseAuthResource<
    ResponseSigninDto,
    SigninPayload,
    OAuthPayload,
    RequestResetTokenDto,
    ResponseResetTokenDto
  >(http);
}

export type AuthResource = ReturnType<typeof createAuthResource>;
