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
    "@softsurgery/ui",
    "@softsurgery/lib",
    "@softsurgery/components",
    "@softsurgery/contexts",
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
