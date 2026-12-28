import type { AxiosInstance } from "axios";
import { createSessionResource as createBaseSessionResource } from "@softsurgery/x-materials";
import type {
  CreateSessionDto,
  ResponseSessionDto,
  ResponseSessionTimelineEntryDto,
} from "../types";
import type {
  Paginated,
  QueryParams,
  UpdateSessionDto,
} from "@softsurgery/x-materials";

export function createSessionResource(http: AxiosInstance) {
  const base = createBaseSessionResource<
    ResponseSessionDto,
    CreateSessionDto,
    UpdateSessionDto,
    Paginated<ResponseSessionDto>,
    QueryParams
  >(http);

  const timeline = async (
    sessionId: number,
  ): Promise<ResponseSessionTimelineEntryDto[]> => {
    const response = await http.get<ResponseSessionTimelineEntryDto[]>(
      `/current-session/${sessionId}/timeline`,
    );
    return response.data;
  };

  return {
    ...base,
    timeline,
  };
}

export type SessionResource = ReturnType<typeof createSessionResource>;
