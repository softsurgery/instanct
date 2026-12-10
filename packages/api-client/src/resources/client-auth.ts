import type { AxiosInstance } from "axios";
import { createClientAuthResource as createBaseClientAuthResource } from "@softsurgery/x-materials";
import type {
  RequestClientCompleteOAuthDto,
  RequestClientOAuthDto,
  RequestClientSignInDto,
  RequestClientUpdateMailDto,
  RequestClientUpdatePasswordDto,
  RequestClientVerifyEmailDto,
  RequestSpecializedClientSignUpDto,
  ResponseClientSigninDto,
  ResponseClientSignupDto,
} from "../types";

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
