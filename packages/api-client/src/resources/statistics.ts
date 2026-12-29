import type { AxiosInstance } from "axios";
import type { ResponseSessionStatisticsDto, SessionType } from "../types";

export function createStatisticsResource(http: AxiosInstance) {
  const sessions = async (
    sessionType?: SessionType,
  ): Promise<ResponseSessionStatisticsDto> => {
    const response = await http.get<ResponseSessionStatisticsDto>(
      "/statistics/sessions",
      {
        params: sessionType ? { sessionType } : undefined,
      },
    );
    return response.data;
  };

  return {
    sessions,
  };
}

export type StatisticsResource = ReturnType<typeof createStatisticsResource>;
