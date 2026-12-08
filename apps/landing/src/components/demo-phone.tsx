"use client";

import { useTranslation } from "react-i18next";
import { DemoPhone as SharedDemoPhone } from "@softsurgery/components";
import { site } from "@/lib/site";

export function DemoPhone() {
  const { t } = useTranslation("landing");

  return (
    <SharedDemoPhone
      src={site.urls.mobileDemo}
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
