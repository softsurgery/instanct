import * as AuthSession from "expo-auth-session";
import type {
  ClientAuthResource,
  RequestClientCompleteOAuthDto,
} from "api-client";
import type {
  RequestClientOAuthDto,
  RequestClientSignInDto,
  RequestClientUpdateMailDto,
  RequestClientVerifyEmailDto,
} from "@softsurgery/auth/shared";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { device as deviceUtils } from "@softsurgery/mobile-lib";

const saveClientTokens = (accessToken: string, refreshToken: string) => {
  useAuthPersistStore.getState().setTokens(accessToken, refreshToken);
};

const emailCallbackUrl = () =>
  AuthSession.makeRedirectUri({
    path: "main/profile/email-success",
  });

export function bindMobileClientAuth(clientAuth: ClientAuthResource) {
  return {
    ...clientAuth,
    signIn: async (payload: RequestClientSignInDto) => {
      const deviceInfo = deviceUtils.info.getClientInfo();
      const fingerprint = await deviceUtils.info.getFingerprint();
      const response = await clientAuth.signIn({
        device: deviceInfo.device,
        os: deviceInfo.os,
        ...payload,
        fingerprint: payload.fingerprint || fingerprint,
      });
      saveClientTokens(response.access_token, response.refresh_token);
      return response;
    },
    ssoSignIn: async (payload: RequestClientOAuthDto) => {
      const deviceInfo = deviceUtils.info.getClientInfo();
      const fingerprint = await deviceUtils.info.getFingerprint();
      const response = await clientAuth.ssoSignIn({
        device: deviceInfo.device,
        os: deviceInfo.os,
        ...payload,
        fingerprint: payload.fingerprint || fingerprint,
      });
      if (response.access_token && response.refresh_token) {
        saveClientTokens(response.access_token, response.refresh_token);
      }
      return response;
    },
    completeSsoSignUp: async (payload: RequestClientCompleteOAuthDto) => {
      const deviceInfo = deviceUtils.info.getClientInfo();
      const fingerprint = await deviceUtils.info.getFingerprint();
      const response = await clientAuth.completeSsoSignUp({
        device: deviceInfo.device,
        os: deviceInfo.os,
        ...payload,
        fingerprint: payload.fingerprint || fingerprint,
      });
      saveClientTokens(response.access_token, response.refresh_token);
      return response;
    },
    sendVerifyEmail: async (payload: RequestClientVerifyEmailDto = {}) =>
      clientAuth.sendVerifyEmail({
        ...payload,
        callbackUrl: payload.callbackUrl ?? emailCallbackUrl(),
      }),
    updateEmail: async (payload: RequestClientUpdateMailDto) =>
      clientAuth.updateEmail({
        ...payload,
        callbackUrl: payload.callbackUrl ?? emailCallbackUrl(),
      }),
  };
}
