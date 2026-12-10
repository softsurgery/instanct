import type { ResponseSigninDto as BaseResponseSigninDto } from "@softsurgery/x-materials";
import type { ResponseUserDto } from "./user-management";

export interface ResponseSigninDto
  extends BaseResponseSigninDto<ResponseUserDto> {}
