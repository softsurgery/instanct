import {
  ParamVariant,
  type ConfigurationListFieldSchema,
  type ResponseConfigurationNamespaceDto as BaseResponseConfigurationNamespaceDto,
  type ResponseConfigurationParamDto as BaseResponseConfigurationParamDto,
  type UpdateConfigurationParameterDto,
} from "@softsurgery/x-materials";
import type { ResponseUserDto } from "./user-management";

export { ParamVariant };
export type { ConfigurationListFieldSchema, UpdateConfigurationParameterDto };

export interface ResponseConfigurationParamDto
  extends BaseResponseConfigurationParamDto<ResponseUserDto> {}

export interface ResponseConfigurationNamespaceDto
  extends BaseResponseConfigurationNamespaceDto<ResponseUserDto> {}

export enum ConfigurationNamespaces {
  MAPS = "maps",
  PERSONAL_MAP = "personalMap",
  CORE = "core",
  APPLICATION = "application",
}

export enum ApplicationConfigurationParam {
  LANGUAGES = "languages",
  APP_METADATA_NAME = "appMetaData.name",
  APP_METADATA_DESCRIPTION = "appMetaData.description",
  VERSION_IOS_MIN_VERSION = "version.ios.minVersion",
  VERSION_ANDROID_MIN_VERSION = "version.android.minVersion",
  VERSION_IOS_STORE_URL = "version.ios.storeUrl",
  VERSION_ANDROID_STORE_URL = "version.android.storeUrl",
}

export interface PlatformVersionPolicyDto {
  minVersion: string;
  storeUrl: string;
}

export interface AppVersionPolicyDto {
  ios: PlatformVersionPolicyDto;
  android: PlatformVersionPolicyDto;
}
