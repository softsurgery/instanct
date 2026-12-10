import type { AxiosInstance } from "axios";
import { createClientAuthResource as createBaseClientAuthResource } from "@softsurgery/x-materials";
import type { RequestClientCompleteOAuthDto, RequestSpecializedClientSignUpDto, ResponseClientSignupDto } from "../types";
import type { RequestClientOAuthDto, RequestClientSignInDto, RequestClientUpdateMailDto, RequestClientUpdatePasswordDto, RequestClientVerifyEmailDto, ResponseClientSigninDto } from "@softsurgery/x-materials";

export function createClientAuthResource(http: AxiosInstance) {
  return createBaseClientAuthResource<
    ResponseClientSigninDto,
    ResponseClientSignupDto,
    RequestClientSignInDto,
    RequestSpecializedClientSignUpDto,
    RequestClientOAuthDto,
    RequestClientCompleteOAuthDto,
    RequestClientVerifyEmailDto,
    RequestClientUpdateMailDto,
    RequestClientUpdatePasswordDto
  >(http, {
    endpoints: {
      completeSsoSignUp: "/client-custom-auth/oauth/complete",
      signUp: "/client-custom-auth/sign-up",
    },
  });
}

export type ClientAuthResource = ReturnType<typeof createClientAuthResource>;
