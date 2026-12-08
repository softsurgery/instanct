"use client";

import React from "react";
import { useTheme } from "next-themes";
import { useTranslation } from "react-i18next";
import { DemoPhone as SharedDemoPhone } from "@softsurgery/components";
import { site } from "@/lib/site";

export function DemoPhone() {
  const { t } = useTranslation("landing");
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const theme =
    mounted && (resolvedTheme === "light" || resolvedTheme === "dark")
      ? resolvedTheme
      : undefined;

  const postTheme = React.useCallback(() => {
    if (!theme) return;
    iframeRef.current?.contentWindow?.postMessage(
      { type: "instanct:set-theme", theme },
      "*",
    );
  }, [theme]);

  React.useEffect(() => {
    postTheme();
  }, [postTheme]);

  return (
    <SharedDemoPhone
      src={site.urls.mobileDemo}
      queryParams={theme ? { theme } : undefined}
      iframeRef={iframeRef}
      onIframeLoad={postTheme}
      title={t("demo.title")}
      subtitle={t("demo.subtitle")}
      labels={{
        fullscreen: t("demo.fullscreen"),
        exitFullscreen: t("demo.exitFullscreen"),
        iframeTitle: t("demo.iframeTitle"),
        unavailable: t("demo.unavailable"),
        resizeNotice: t("demo.resizeNotice"),
      }}
    />
  );
}
