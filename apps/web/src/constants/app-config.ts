import type { AppConfigValue } from "@softsurgery/contexts";

export const APP_CONFIG: AppConfigValue = {
  media: {
    imageCachePolicy: "disk",
    imageQuality: 75,
    imagePreviewMaxWidth: 1280,
  },
  query: {
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 60 * 24,
    nonPersistedQueryKeys: new Set(["checkHealth", "active-sessions"]),
  },
  auth: {
    allowedRoutes: ["/auth/*"],
  },
};
