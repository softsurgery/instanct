import {
  createAxios,
  type AxiosAuthAdapter,
  type CreateAxiosConfig,
} from "@softsurgery/lib/axios";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { createResources, type ApiResources } from "./resources";

const defaultAuth: AxiosAuthAdapter = {
  getAccessToken: () => useAuthPersistStore.getState().accessToken || undefined,
  getRefreshToken: () =>
    useAuthPersistStore.getState().refreshToken || undefined,
  setTokens: (accessToken, refreshToken) =>
    useAuthPersistStore.getState().setTokens(accessToken, refreshToken),
  logout: () => useAuthPersistStore.getState().logout(),
  isAuthenticated: () => {
    const state = useAuthPersistStore.getState();
    return state.isAuthenticated || !!state.accessToken;
  },
};

export type CreateApiClientConfig = CreateAxiosConfig;

export function createApiClient(config: CreateApiClientConfig) {
  const http = createAxios({
    ...config,
    auth: config.auth ?? defaultAuth,
  });
  return { http, ...createResources(http) };
}

export {
  createAxios,
  type AxiosAuthAdapter,
  type CreateAxiosConfig,
} from "@softsurgery/lib/axios";
export { createResources } from "./resources";
export type { ApiResources } from "./resources";
export type AuthResource = ApiResources["auth"];
export type { BookmarkResource } from "./resources/bookmark";
export type { ChatResource } from "./resources/chat";
export type ClientAuthResource = ApiResources["clientAuth"];
export type { CurrentUserResource } from "./resources/current-user";
export type UserDevicesResource = ApiResources["userDevices"];
export type UserDeviceHistoryResource = ApiResources["userDeviceHistory"];
export type { RequestResource } from "./resources/request";
export type { SessionResource } from "./resources/session";
export type { StatisticsResource } from "./resources/statistics";
export type { ContentPageResource } from "./resources/content";
export type { UserResource } from "./resources/users";
export type { RoleResource } from "./resources/roles";
export type { PermissionResource } from "./resources/permission";
export type {
  PermissionEvaluationConfigResponse,
  PermissionEvaluationEndpoint,
  PermissionEvaluationExpectedAuth,
  PermissionEvaluationFileSchema,
  PermissionEvaluationHttpMethod,
  PermissionEvaluationResource,
} from "./resources/permission-evaluation";
export type { UploadResource } from "./resources/storage";
export type { StorageFolderResource } from "./resources/storage-folder";
export {
  buildViewQueryString,
  type MediaStorageResource,
  type MediaStorageViewOptions,
} from "./resources/media-storage";
export type { LandingConfigurationResource } from "./resources/landing-configuration";
export type { AppVersionResource } from "./resources/app-version";
export type { BugInterestedUserResource } from "./resources/bug-interested-user";
export type { ExperimentalGeolocationResource } from "./resources/experimental-geolocation";
export * from "./hooks";
export * from "./types";
