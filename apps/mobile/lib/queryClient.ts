import { createMobileQueryClient } from "@softsurgery/mobile-lib";
import { APP_CONFIG } from "@/constants/app-config";

export const { queryClient, asyncStoragePersister, shouldDehydrateQuery } =
  createMobileQueryClient({
    nonPersistedQueryKeys: APP_CONFIG.query.nonPersistedQueryKeys,
    staleTime: APP_CONFIG.query.staleTime,
    gcTime: APP_CONFIG.query.gcTime,
  });
