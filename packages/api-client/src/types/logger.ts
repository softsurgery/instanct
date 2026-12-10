import type {
  LogEntry as BaseLogEntry,
  ResponseLogDto as BaseResponseLogDto,
} from "@softsurgery/x-materials";
import type { ResponseUserDto } from "./user-management";

export type LogEntry = BaseLogEntry<ResponseUserDto>;
export type ResponseLogDto = BaseResponseLogDto<ResponseUserDto>;
