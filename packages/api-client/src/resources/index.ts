import type { AxiosInstance } from "axios";
import {
  createAuthResource,
  createClientAuthResource,
} from "@softsurgery/auth/shared";
import type {
  RequestClientCompleteOAuthDto,
  RequestSpecializedClientSignUpDto,
  ResponseClientSignupDto,
  ResponseSigninDto,
} from "../types";
import { createBookmarkResource } from "./bookmark";
import { createChatResource } from "./chat";
import { createLandingConfigurationResource } from "./landing-configuration";
import { createConfigurationResource } from "./configuration";
import { createContentPageResource } from "./content";
import { createCurrentUserResource } from "./current-user";
import { createUserDevicesResource } from "./user-devices";
import { createUserDeviceHistoryResource } from "./user-device-history";
import { createEducationResource } from "./education";
import { createExperienceResource } from "./experience";
import { createFollowResource } from "./follow";
import { createLoggerResource } from "./logger";
import { createNotificationResource } from "./notification";
import { createPermissionResource } from "./permission";
import { createPermissionEvaluationResource } from "./permission-evaluation";
import { createRefImplResource } from "./ref-impl";
import { createRefParamResource } from "./ref-param";
import { createRefTypeResource } from "./ref-type";
import { createRequestResource } from "./request";
import { createRoleResource } from "./roles";
import { createSessionResource } from "./session";
import { createStatisticsResource } from "./statistics";
import { createUploadResource } from "./storage";
import { createStorageFolderResource } from "./storage-folder";
import { createMediaStorageResource } from "./media-storage";
import { createUserResource } from "./users";
import { createBugResource } from "./bug";
import { createBugInterestedUserResource } from "./bug-interested-user";
import { createFeedbackResource } from "./feedback";
import { createTemplateResource } from "./template";
import { createAppVersionResource } from "./app-version";
import { createExperimentalGeolocationResource } from "./experimental-geolocation";

export function createResources(http: AxiosInstance) {
  return {
    auth: createAuthResource<ResponseSigninDto>(http),
    clientAuth: createClientAuthResource<
      ResponseClientSignupDto,
      RequestSpecializedClientSignUpDto,
      RequestClientCompleteOAuthDto
    >(http, {
      endpoints: {
        completeSsoSignUp: "/client-custom-auth/oauth/complete",
        signUp: "/client-custom-auth/sign-up",
      },
    }),
    currentUser: createCurrentUserResource(http),
    session: createSessionResource(http),
    statistics: createStatisticsResource(http),
    request: createRequestResource(http),
    chat: createChatResource(http),
    bookmark: createBookmarkResource(http),
    userDevices: createUserDevicesResource(http),
    userDeviceHistory: createUserDeviceHistoryResource(http),
    admin: {
      logger: createLoggerResource(http),
      permission: createPermissionResource(http),
      permissionEvaluation: createPermissionEvaluationResource(http),
      refParam: createRefParamResource(http),
      refType: createRefTypeResource(http),
      role: createRoleResource(http),
      user: createUserResource(http),
      configuration: createConfigurationResource(http),
      contentPage: createContentPageResource(http),
      template: createTemplateResource(http),
      bugReport: createBugResource(http),
      bugInterestedUser: createBugInterestedUserResource(http),
      feedback: createFeedbackResource(http),
      experimentalGeolocation: createExperimentalGeolocationResource(http),
    },
    contentPage: createContentPageResource(http),
    template: createTemplateResource(http),
    upload: createUploadResource(http),
    storageFolder: createStorageFolderResource(http),
    mediaStorage: createMediaStorageResource(http),
    notification: createNotificationResource(http),
    follow: createFollowResource(http),
    experience: createExperienceResource(http),
    education: createEducationResource(http),
    refImpl: createRefImplResource(http),
    landingConfiguration: createLandingConfigurationResource(http),
    appVersion: createAppVersionResource(http),
  };
}

export type ApiResources = ReturnType<typeof createResources>;
