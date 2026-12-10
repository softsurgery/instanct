import type { AxiosInstance } from "axios";
import { createAuthResource as createBaseAuthResource } from "@softsurgery/x-materials";
import type { RequestResetTokenDto, ResponseResetTokenDto, ResponseSigninDto } from "../types";
import type { OAuthPayload, SigninPayload } from "@softsurgery/x-materials";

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
