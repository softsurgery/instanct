"use client";

import React from "react";
import { useTranslation } from "react-i18next";

const PREVIEW_PLAYBACK_RATE = 0.35;

export function ProductPreview() {
  const { t } = useTranslation("landing");

  const applyPlaybackRate = React.useCallback(
    (el: HTMLVideoElement | null) => {
      if (el) {
        el.defaultPlaybackRate = PREVIEW_PLAYBACK_RATE;
        el.playbackRate = PREVIEW_PLAYBACK_RATE;
      }
    },
    [],
  );

  return (
    <div className="relative mx-auto w-full max-w-[280px]">
      <div className="absolute top-[18%] -left-[4px] h-5 w-[4px] rounded-l-sm bg-neutral-700 dark:bg-neutral-400" />
      <div className="absolute top-[26%] -left-[4px] h-10 w-[4px] rounded-l-sm bg-neutral-700 dark:bg-neutral-400" />
      <div className="absolute top-[36%] -left-[4px] h-10 w-[4px] rounded-l-sm bg-neutral-700 dark:bg-neutral-400" />
      <div className="absolute top-[30%] -right-[4px] h-16 w-[4px] rounded-r-sm bg-neutral-700 dark:bg-neutral-400" />

      <div className="relative rounded-[2.7rem] bg-gradient-to-b from-neutral-700 via-neutral-950 to-black p-[11px] shadow-[0_28px_60px_-18px_rgba(0,0,0,0.55)] ring-1 ring-black/30 dark:from-neutral-400 dark:via-neutral-600 dark:to-neutral-800 dark:ring-white/25 dark:shadow-[0_28px_60px_-18px_rgba(0,0,0,0.8)]">
        <div className="relative aspect-[9/19.5] overflow-hidden rounded-[2.15rem] bg-black">
          <video
            ref={applyPlaybackRate}
            onLoadedMetadata={(e) => applyPlaybackRate(e.currentTarget)}
            src="/preview-light.mp4"
            aria-label={t("hero.previewLightAlt")}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="h-full w-full object-cover dark:hidden"
          />
          <video
            ref={applyPlaybackRate}
            onLoadedMetadata={(e) => applyPlaybackRate(e.currentTarget)}
            src="/preview-dark.mp4"
            aria-label={t("hero.previewDarkAlt")}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="hidden h-full w-full object-cover dark:block"
          />
        </div>
      </div>
    </div>
  );
}
