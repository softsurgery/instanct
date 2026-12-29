import {
  SessionStatus,
  type CreateSessionDto as BaseCreateSessionDto,
  type ResponseSessionDto as BaseResponseSessionDto,
} from "@softsurgery/x-materials";
import type { ResponseUserDto } from "./user-management";
import type { ResponseRequestDto } from "./request";

export enum SessionType {
  DEFAULT = "",
  MAP_SESSION = "map-session",
}

export interface MapSessionPayload {
  objectives: number[];
}

export interface ResponseSessionDto<T = any>
  extends BaseResponseSessionDto<T, ResponseUserDto, SessionType> {
  title?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface CreateSessionDto<T = any>
  extends BaseCreateSessionDto<T, SessionType> {
  title?: string;
  latitude?: number;
  longitude?: number;
}

export enum SessionTimelineEventKind {
  START = "start",
  INCOMING_REQUEST = "incoming",
  OUTGOING_REQUEST = "outgoing",
  BOOKMARK = "bookmark",
  END = "end",
  SCHEDULED_END = "scheduledEnd",
}

export interface ResponseSessionTimelineEntryDto {
  id: string;
  kind: SessionTimelineEventKind;
  timestamp: Date | string;
  user?: ResponseUserDto;
  request?: ResponseRequestDto;
}
