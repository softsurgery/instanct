import React from "react";
import { useRouter } from "next/router";
import { useTheme } from "next-themes";
import { useTranslation } from "react-i18next";
import {
  DemoPhone,
  DemoPhoneControls,
  type DemoPhoneHandle,
  type DeviceCanvas,
} from "@softsurgery/components";
import { useBreadcrumb, useIntro, useUI } from "@softsurgery/contexts";

export function AppSimulatorPortal() {
  const { t, i18n } = useTranslation("service-management");
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const demoPhoneRef = React.useRef<DemoPhoneHandle | null>(null);
  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);
  const router = useRouter();
  const { setRoutes, clearRoutes } = useBreadcrumb();
  const { setIntro, clearIntro, setFloating, clearFloating } = useIntro();
  const { setEnableMainOverflow, clearEnableMainOverflow } = useUI();

  const title = t("appSimulator.title", "App Simulator");
  const subtitle = t(
    "appSimulator.subtitle",
    "Test and inspect the mobile client live across iPhone and iPad viewports.",
  );

  const labels = React.useMemo(
    () => ({
      fullscreen: t("appSimulator.fullscreen", "Full screen"),
      exitFullscreen: t("appSimulator.exitFullscreen", "Exit full screen"),
      iframeTitle: t(
        "appSimulator.iframeTitle",
        "Instanct mobile app simulator",
      ),
      unavailable: t(
        "appSimulator.unavailable",
        "Live simulator URL is not configured.",
      ),
      resizeNotice: t(
        "appSimulator.resizeNotice",
        "Please resize your browser to be able to use the app.",
      ),
    }),
    [t],
  );

  React.useEffect(() => {
    setRoutes?.([
      {
        title: t("breadcrumbs.serviceManagement", "Service Management"),
        href: "#",
      },
      {
        title: t("breadcrumbs.appSimulator", "App Simulator"),
        href: "/service-management/app-simulator",
      },
    ]);
    setIntro?.(title, subtitle);
    setEnableMainOverflow?.(false);
    return () => {
      clearRoutes?.();
      clearIntro?.();
      clearEnableMainOverflow?.();
    };
  }, [
    setRoutes,
    clearRoutes,
    setIntro,
    clearIntro,
    setEnableMainOverflow,
    clearEnableMainOverflow,
    title,
    subtitle,
    t,
  ]);

  const device: DeviceCanvas =
    router.query.device === "ipad" ? "ipad" : "iphone";

  const handleDeviceChange = React.useCallback(
    (nextDevice: DeviceCanvas) => {
      router.replace(
        {
          pathname: router.pathname,
          query: { ...router.query, device: nextDevice },
        },
        undefined,
        { shallow: true, scroll: false },
      );
    },
    [router],
  );

  React.useEffect(() => {
    setFloating?.(
      <DemoPhoneControls
        device={device}
        onDeviceChange={handleDeviceChange}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => demoPhoneRef.current?.toggleFullscreen()}
        labels={labels}
      />,
    );

    return () => {
      clearFloating?.();
    };
  }, [
    clearFloating,
    device,
    handleDeviceChange,
    isFullscreen,
    labels,
    setFloating,
  ]);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const theme =
    mounted && (resolvedTheme === "light" || resolvedTheme === "dark")
      ? resolvedTheme
      : undefined;

  const baseLang = (i18n.resolvedLanguage ?? i18n.language)?.split("-")[0];
  const language =
    mounted && (baseLang === "en" || baseLang === "fr" || baseLang === "ar")
      ? baseLang
      : undefined;

  const postParentState = React.useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    if (theme) {
      win.postMessage({ type: "instanct:set-theme", theme }, "*");
    }
    if (language) {
      win.postMessage({ type: "instanct:set-language", language }, "*");
    }
  }, [theme, language]);

  React.useEffect(() => {
    postParentState();
  }, [postParentState]);

  return (
    <DemoPhone
      ref={demoPhoneRef}
      src={process.env.NEXT_PUBLIC_MOBILE_DEMO_URL ?? ""}
      device={device}
      onDeviceChange={handleDeviceChange}
      onFullscreenChange={setIsFullscreen}
      hideHeader
      queryParams={{ theme, lang: language }}
      iframeRef={iframeRef}
      onIframeLoad={postParentState}
      className="h-full min-h-0 flex-1"
      title={title}
      subtitle={subtitle}
      labels={labels}
    />
  );
}
