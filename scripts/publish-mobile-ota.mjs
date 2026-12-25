#!/usr/bin/env node
/**
 * Publish an `expo export` dist directory to the self-hosted OTA endpoints in apps/api.
 *
 * Usage:
 *   EXPO_UPDATES_UPLOAD_TOKEN=... node scripts/publish-mobile-ota.mjs \
 *     --dist apps/mobile/dist \
 *     --channel preview \
 *     --runtime-version 1.2.1 \
 *     --api-url https://api.instanct.com \
 *     [--release-id my-release-id]
 */

import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[key] = next;
      i++;
    } else {
      args[key] = "true";
    }
  }
  return args;
}

async function collectFiles(rootDir, currentDir = rootDir) {
  const entries = await fsp.readdir(currentDir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(rootDir, fullPath)));
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, fullPath).split(path.sep).join("/");
      files.push({ fullPath, rel });
    }
  }
  return files;
}

async function fetchWithRetry(url, init, { maxRetries = 5 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, init);
    if (res.status !== 429 || attempt >= maxRetries) {
      return res;
    }
    const retryAfterHeader = res.headers.get("retry-after");
    const retryAfterSeconds = retryAfterHeader
      ? Number.parseInt(retryAfterHeader, 10)
      : NaN;
    const waitMs =
      Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
        ? retryAfterSeconds * 1000
        : Math.min(60000, 10000 * (attempt + 1));
    console.warn(
      `Received HTTP 429 for ${url}; retrying in ${Math.round(waitMs / 1000)}s (attempt ${attempt + 1}/${maxRetries})...`,
    );
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const distDir = path.resolve(args.dist || "apps/mobile/dist");
  const channel = args.channel;
  const runtimeVersion = args["runtime-version"];
  const apiUrl = (args["api-url"] || "").replace(/\/+$/, "");
  const token = process.env.EXPO_UPDATES_UPLOAD_TOKEN;
  const releaseId =
    args["release-id"] ||
    `${new Date().toISOString().replace(/[:.]/g, "-")}-${(
      process.env.GITHUB_SHA || "local"
    ).slice(0, 7)}`;

  if (!channel || !runtimeVersion || !apiUrl) {
    console.error(
      "Missing required arguments: --channel, --runtime-version, --api-url",
    );
    process.exit(1);
  }
  if (!token) {
    console.error("Missing EXPO_UPDATES_UPLOAD_TOKEN environment variable");
    process.exit(1);
  }
  const metadataPath = path.join(distDir, "metadata.json");
  if (!fs.existsSync(metadataPath)) {
    console.error(
      `Missing metadata.json in ${distDir}. Run expo export first.`,
    );
    process.exit(1);
  }

  const files = await collectFiles(distDir);
  console.log(
    `Uploading ${files.length} files for ${channel}/${runtimeVersion}/${releaseId} to ${apiUrl}...`,
  );

  const baseReleaseUrl = `${apiUrl}/api/updates/releases/${encodeURIComponent(
    channel,
  )}/${encodeURIComponent(runtimeVersion)}/${encodeURIComponent(releaseId)}`;

  for (const file of files) {
    const buffer = await fsp.readFile(file.fullPath);
    const form = new FormData();
    form.append("file", new Blob([buffer]), path.basename(file.fullPath));

    const uploadUrl = `${baseReleaseUrl}/files?path=${encodeURIComponent(file.rel)}`;
    const res = await fetchWithRetry(uploadUrl, {
      method: "PUT",
      headers: {
        "x-updates-token": token,
      },
      body: form,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(
        `Failed to upload ${file.rel}: HTTP ${res.status} ${body}`,
      );
    }
  }

  const activateRes = await fetchWithRetry(`${baseReleaseUrl}/activate`, {
    method: "POST",
    headers: {
      "x-updates-token": token,
    },
  });
  if (!activateRes.ok) {
    const body = await activateRes.text().catch(() => "");
    throw new Error(
      `Failed to activate release ${releaseId}: HTTP ${activateRes.status} ${body}`,
    );
  }

  const pointer = await activateRes.json();
  console.log("Activated OTA release:", JSON.stringify(pointer));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
