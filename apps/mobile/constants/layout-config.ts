import React from "react";
import { cn } from "@softsurgery/lib";
import { useScreenOrientation } from "@softsurgery/mobile-hooks";
import type { LayoutConfigValue } from "@softsurgery/contexts";

const ACTION_SHEET_BG_LIGHT = require("~/assets/images/action-sheet-bg-light.png");
const ACTION_SHEET_BG_DARK = require("~/assets/images/action-sheet-bg.png");

export function useBootstrapLayoutConfig(): LayoutConfigValue {
  const { isLandscape } = useScreenOrientation();

  return React.useMemo(
    () =>
      isLandscape
        ? {
            hasBackground: true,
            backgroundImages: {
              light: ACTION_SHEET_BG_LIGHT,
              dark: ACTION_SHEET_BG_DARK,
            },
            safeAreaClassNames: {
              safearea: cn("bg-transparent"),
              wrapper: cn("bg-transparent border border-border rounded-xl"),
            },
            applicationHeaderClassNames: {
              wrapper: cn("border-b border-border pb-2"),
            },
          }
        : {
            hasBackground: true,
            backgroundImages: {
              light: ACTION_SHEET_BG_LIGHT,
              dark: ACTION_SHEET_BG_DARK,
            },
            safeAreaClassNames: {
              safearea: cn("bg-transparent"),
              wrapper: cn("bg-transparent"),
            },
            applicationHeaderClassNames: {
              wrapper: cn("border-b border-x border-border bg-transparent pb-2"),
            },
          },
    [isLandscape],
  );
}
