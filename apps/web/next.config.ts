import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withSentryConfig } from "@sentry/nextjs/config";
import { getAllowedDevOrigins } from "../../packages/softsurgery-abstractions/scripts/allowed-dev-origins";
import { sentryRelease } from "./sentry-release";

const dir = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(dir, "../..");

const nextConfig: NextConfig = {
  allowedDevOrigins: getAllowedDevOrigins([
    "app-dev.instanct.com",
    "api-dev.instanct.com",
    "landing-dev.instanct.com",
  ]),
  transpilePackages: [
    "@softsurgery/auth",
    "@softsurgery/chat-materials",
    "@softsurgery/map-materials",
    "@softsurgery/notification-materials",
    "@softsurgery/storage-consumer",
    "@softsurgery/ui",
    "@softsurgery/components",
    "@softsurgery/form-builder",
    "@softsurgery/datatable-builder",
    "@softsurgery/hooks",
    "@softsurgery/contexts",
    "@softsurgery/lib",
    "@softsurgery/template",
    "@softsurgery/um",
    "i18n",
  ],
  reactStrictMode: true,
  agentRules: false,
  outputFileTracingRoot: monorepoRoot,
  output: "standalone",
  turbopack: {
    root: monorepoRoot,
  },
};

export default withSentryConfig(nextConfig, {
  silent: true,
  tunnelRoute: "/monitoring",
  sourcemaps: {
    disable: true,
  },
  release: {
    name: sentryRelease,
    create: false,
  },
});
