import {
  OAuthProvider,
  type OAuthPayload,
  type OAuthRequestDto,
  type ResponseSigninDto as BaseResponseSigninDto,
  type SigninPayload,
} from "@softsurgery/x-materials";
import type { ResponseUserDto } from "./user-management";

export { OAuthProvider };
export type { OAuthPayload, OAuthRequestDto, SigninPayload };

export interface ResponseSigninDto
  extends BaseResponseSigninDto<ResponseUserDto> {}
