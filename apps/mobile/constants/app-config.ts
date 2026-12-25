import type { AppConfigValue } from "@softsurgery/contexts";

export const APP_CONFIG: AppConfigValue = {
  media: {
    imageCachePolicy: "disk",
    imageQuality: 75,
    imagePreviewMaxWidth: 1280,
  },
  query: {
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 15, // garbage-collect inactive queries from RAM after 15m
    nonPersistedQueryKeys: new Set([
      "checkHealth",
      "active-sessions",
      "app-version-policy",
    ]),
  },
  orientation: {
    minScreenSize: 600,
    allowInDev: true,
  },
  languages: [
    { code: "en" },
    { code: "fr" },
  ],
  auth: {
    allowedRoutes: ["/", "/main", "/auth/*", "/oauth"],
  },
};
