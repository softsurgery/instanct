"use client";

import Image from "next/image";
import { useTranslation } from "react-i18next";
import { cn } from "@softsurgery/lib";
import { useData } from "@/contexts/data-context";

type StoreBadgesProps = {
  className?: string;
  badgeClassName?: string;
};

export function StoreBadges({ className, badgeClassName }: StoreBadgesProps) {
  const { t } = useTranslation("landing");
  const { iosStoreUrl, androidStoreUrl } = useData();

  const badges = [
    {
      href: iosStoreUrl || "/#get-started",
      isExternal: Boolean(iosStoreUrl),
      ariaLabel: t("store.appStoreAria"),
      src: "/get-apple.png",
      alt: t("store.appStoreAlt"),
      width: 1912,
      height: 651,
    },
    {
      href: androidStoreUrl || "/#get-started",
      isExternal: Boolean(androidStoreUrl),
      ariaLabel: t("store.playStoreAria"),
      src: "/get-google.png",
      alt: t("store.playStoreAlt"),
      width: 1918,
      height: 651,
    },
  ];

  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      {badges.map((badge) => (
        <a
          key={badge.src}
          href={badge.href}
          target={badge.isExternal ? "_blank" : undefined}
          rel={badge.isExternal ? "noopener noreferrer" : undefined}
          aria-label={badge.ariaLabel}
          className="transition-opacity hover:opacity-90"
        >
          <Image
            src={badge.src}
            alt={badge.alt}
            width={badge.width}
            height={badge.height}
            className={cn("h-11 w-auto", badgeClassName)}
          />
        </a>
      ))}
    </div>
  );
}
