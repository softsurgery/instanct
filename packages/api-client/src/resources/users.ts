import type { AxiosInstance } from "axios";
import { createUserResource as createBaseUserResource } from "@softsurgery/um";
import type { CreateUserDto, ResponseUserDto, UpdateUserDto } from "../types";
import type { Paginated, QueryParams } from "@softsurgery/x-materials";

export function createUserResource(http: AxiosInstance) {
  const base = createBaseUserResource<
    ResponseUserDto,
    CreateUserDto,
    UpdateUserDto,
    Paginated<ResponseUserDto>,
    QueryParams
  >(http);

  const getIndustries = async (id: string): Promise<number[] | null> => {
    const response = await http.get(`/admin/user/industries/${id}`);
    return response.data;
  };

  return {
    ...base,
    getIndustries,
  };
}

export type UserResource = ReturnType<typeof createUserResource>;
