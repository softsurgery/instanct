import "./persist-storage";
import {
  createApiClient,
  type AxiosAuthAdapter,
} from "api-client";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { device as deviceUtils } from "@softsurgery/mobile-lib";
import {
  createMobileMediaStorageResource,
  createMobileUploadResource,
  type Upload,
} from "@softsurgery/storage-consumer/mobile";
import { bindMobileClientAuth } from "@/lib/client-auth";
import { performLogout } from "@/lib/logout";

const baseURL = process.env.EXPO_PUBLIC_API_BASE_URL || "";
const delayMs = process.env.EXPO_PUBLIC_GLOBAL_DELAY
  ? parseInt(process.env.EXPO_PUBLIC_GLOBAL_DELAY, 10)
  : 0;

const auth: AxiosAuthAdapter = {
  getAccessToken: () => useAuthPersistStore.getState().accessToken || undefined,
  getRefreshToken: () =>
    useAuthPersistStore.getState().refreshToken || undefined,
  setTokens: (accessToken, refreshToken) =>
    useAuthPersistStore.getState().setTokens(accessToken, refreshToken),
  logout: () => useAuthPersistStore.getState().logout(),
  isAuthenticated: () => {
    const store = useAuthPersistStore.getState();
    return store.isAuthenticated || !!store.accessToken;
  },
};

export function createMobileApi() {
  const client = createApiClient({
    baseURL,
    delayMs,
    refreshPath: "/client-auth/refresh-token",
    auth,
    includeLocale: false,
    logoutOnMissingRefresh: true,
    onUnauthorized: () => {
      performLogout();
    },
  });

  client.http.interceptors.request.use(async (config) => {
    if (!config.headers.has("x-device-fingerprint")) {
      try {
        const fingerprint = await deviceUtils.info.getFingerprint();
        if (fingerprint) {
          config.headers.set("x-device-fingerprint", fingerprint);
        }
      } catch {
        // Ignore device fingerprint lookup errors
      }
    }
    return config;
  });

  return {
    ...client,
    clientAuth: bindMobileClientAuth(client.clientAuth),
    upload: createMobileUploadResource<Upload>(client.http),
    mediaStorage: createMobileMediaStorageResource(baseURL),
  };
}

export type MobileApi = ReturnType<typeof createMobileApi>;

export const api = createMobileApi();
