import type { ResponseUserDto } from "./user-management";
import type { DatabaseEntity } from "@softsurgery/x-materials";

export interface CreateGeolocationDto {
  latitude: number;
  longitude: number;
}

export interface ResponseGeolocationDto extends DatabaseEntity {
  id: number;
  latitude: number;
  longitude: number;
  user: ResponseUserDto;
  userId: string;
}
