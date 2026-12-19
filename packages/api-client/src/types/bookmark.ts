import type { ResponseUserDto } from "./user-management";
import type { DatabaseEntity } from "@softsurgery/x-materials";

export interface ResponseUserBookmarkDto extends DatabaseEntity {
  id: number;
  userId: string;
  user?: ResponseUserDto;
  bookmarkId: string;
  bookmark?: ResponseUserDto;
}
