import {
  SessionStatus,
  type CreateSessionDto as BaseCreateSessionDto,
  type ResponseSessionDto as BaseResponseSessionDto,
  type UpdateSessionDto,
} from "@softsurgery/x-materials";
import type { ResponseUserDto } from "./user-management";

export { SessionStatus };
export type { UpdateSessionDto };

export enum SessionType {
  DEFAULT = "",
  MAP_SESSION = "map-session",
}

export interface MapSessionPayload {
  objectives: number[];
}

export interface ResponseSessionDto<T = any>
  extends BaseResponseSessionDto<T, ResponseUserDto, SessionType> {}

export interface CreateSessionDto<T = any>
  extends BaseCreateSessionDto<T, SessionType> {}
