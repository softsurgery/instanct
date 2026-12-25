import type { DatabaseEntity } from "@softsurgery/x-materials";

export interface ResponseUserDeviceDto extends DatabaseEntity {
  id: string;
  userId: string;
  fingerprint: string;
  deviceName?: string;
  deviceModel?: string;
  os?: string;
  isTrusted: boolean;
}

export interface CreateUserDeviceDto {
  fingerprint: string;
  deviceName?: string;
  deviceModel?: string;
  os?: string;
  isTrusted?: boolean;
}

export interface UpdateUserDeviceDto {
  deviceName?: string;
  deviceModel?: string;
  os?: string;
  isTrusted?: boolean;
}
