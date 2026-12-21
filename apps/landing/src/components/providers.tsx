"use client";

import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@softsurgery/contexts";
import { ChunkSkewGuard } from "@softsurgery/components";
import i18n from "@/i18n";
import { DocumentMetaSync } from "@/components/document-meta-sync";
import { DataProvider } from "@/contexts/data-context";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
const versionUrl = apiBaseUrl ? `${apiBaseUrl}/app/version` : undefined;

export function Providers({
  children,
  lng,
}: {
  children: React.ReactNode;
  lng: string;
}) {
  if (i18n.resolvedLanguage !== lng) {
    void i18n.changeLanguage(lng);
  }

  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        <DocumentMetaSync />
        <ChunkSkewGuard versionUrl={versionUrl}>
          <DataProvider>{children}</DataProvider>
        </ChunkSkewGuard>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
