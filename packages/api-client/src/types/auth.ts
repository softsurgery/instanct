import type { ResponseSigninDto as BaseResponseSigninDto } from "@softsurgery/auth/shared";
import type { ResponseUserDto } from "./user-management";

export interface ResponseSigninDto extends BaseResponseSigninDto<ResponseUserDto> {}
