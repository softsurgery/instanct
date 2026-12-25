import "@/lib/persist-storage";
import { APP_CONFIG } from "@/constants/app-config";
import { useBootstrapMonitorConfig } from "@/constants/monitor-config";
import { useBootstrapLayoutConfig } from "@/constants/layout-config";
import { useBootstrapChatConfig } from "@/constants/chat-config";
import {
  AppConfigProvider,
  ChatConfigProvider,
  LayoutConfigProvider,
  LoaderProvider,
  MonitorConfigProvider,
  useLayoutConfig,
} from "@softsurgery/contexts";
import { splashPrevented } from "@/lib/splash-screen";
import { NAV_THEME, THEME } from "@/lib/theme";
import { cn } from "@softsurgery/lib";
import { ThemeProvider } from "expo-router/react-navigation";
import { useColorScheme } from "nativewind";
import { PortalHost } from "@rn-primitives/portal";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { focusManager } from "@tanstack/react-query";
import { SplashScreen, Stack, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Localization from "expo-localization";
import * as SystemUI from "expo-system-ui";
import { Image } from "expo-image";
import React from "react";
import {
  ActivityIndicator,
  AppState,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { enableScreens } from "react-native-screens";
import "../global.css";
import i18n from "i18n/mobile";
import { I18nextProvider, useTranslation } from "react-i18next";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Toaster } from "sonner-native";
import { VideoThumbnailGeneratorHost } from "@softsurgery/mobile-components";
import { clearVideoThumbnailMemoryCache } from "@softsurgery/mobile-components/lib/video";
import {
  asyncStoragePersister,
  queryClient,
  shouldDehydrateQuery,
} from "@/lib/query-client";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ApiProvider, type ApiClient } from "@softsurgery/contexts";
import { api } from "@/lib/api";
import { LoaderOverlay } from "@softsurgery/contexts/LoaderOverlay";
import {
  useCustomCursor,
  useDocumentTitle,
  usePreferencePersistStore,
} from "@softsurgery/hooks";
import {
  useWebThemeSync,
  useVersionPersistStore,
} from "@softsurgery/mobile-hooks";
import { UpdateGate } from "@/components/version/UpdateGate";
import { AppMonitorOverlay } from "@/components/monitor/AppMonitorOverlay";
import { setAndroidNavigationBar } from "@softsurgery/mobile-components/lib/android-navigation-bar";
import {
  clearImageMemoryCache,
  configureScreenOrientation,
  isAndroidEdgeToEdgeNativelyEnabled,
} from "@softsurgery/mobile-lib";
import {
  hslToHex,
  PaletteProvider,
  useApplicationVersionCheck,
  useColorPalette,
  useQueryParam,
} from "@softsurgery/mobile-hooks";

export { ErrorBoundary } from "expo-router";

const ANDROID_EDGE_TO_EDGE_NATIVE = isAndroidEdgeToEdgeNativelyEnabled();

if (Platform.OS === "web") {
  enableScreens(true);
}

interface RootLayoutContentProps {
  isPreferenceReady: boolean;
  isVersionReady: boolean;
}

function RootLayoutContent({
  isPreferenceReady,
  isVersionReady,
}: RootLayoutContentProps) {
  const { colorScheme, palette } = useColorPalette();
  const { setColorScheme } = useColorScheme();
  const { hasAppBackground, appBackgroundImages } = useLayoutConfig();
  const forcedTheme = useQueryParam<"light" | "dark" | "system">("theme");
  const forcedLanguage = useQueryParam<"en" | "fr" | "ar" | "system">("lang");
  useWebThemeSync(colorScheme);

  const applyLanguage = React.useCallback(
    (nextLanguage: "en" | "fr" | "ar" | "system") => {
      usePreferencePersistStore.getState().setLanguage(nextLanguage);
      const resolvedLang =
        nextLanguage === "system"
          ? (Localization.getLocales()[0]?.languageCode as
              "en" | "fr" | "ar") || "en"
          : nextLanguage;
      void i18n.changeLanguage(resolvedLang);
    },
    [],
  );

  React.useEffect(() => {
    if (!isPreferenceReady || !forcedTheme) return;
    setColorScheme(forcedTheme);
    usePreferencePersistStore.getState().setTheme(forcedTheme);
  }, [isPreferenceReady, forcedTheme, setColorScheme]);

  React.useEffect(() => {
    if (!isPreferenceReady || !forcedLanguage) return;
    applyLanguage(forcedLanguage);
  }, [isPreferenceReady, forcedLanguage, applyLanguage]);

  React.useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "instanct:set-theme") {
        const nextTheme = event.data.theme;
        if (
          nextTheme === "light" ||
          nextTheme === "dark" ||
          nextTheme === "system"
        ) {
          setColorScheme(nextTheme);
          usePreferencePersistStore.getState().setTheme(nextTheme);
        }
      } else if (event.data?.type === "instanct:set-language") {
        const nextLanguage = event.data.language;
        if (
          nextLanguage === "en" ||
          nextLanguage === "fr" ||
          nextLanguage === "ar" ||
          nextLanguage === "system"
        ) {
          applyLanguage(nextLanguage);
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [setColorScheme, applyLanguage]);
  const { isChecking, hasConfirmedMandatoryUpdate } =
    useApplicationVersionCheck();

  React.useEffect(() => {
    if (!isPreferenceReady || !isVersionReady || isChecking) return;

    void (async () => {
      try {
        await splashPrevented;
        await SplashScreen.hideAsync();
      } catch {
        // Splash may already be hidden (e.g. dev fast refresh).
      }
    })();
  }, [isPreferenceReady, isVersionReady, isChecking]);

  React.useEffect(() => {
    void SystemUI.setBackgroundColorAsync(hslToHex(palette.background)).catch(
      () => {},
    );
    setAndroidNavigationBar(colorScheme === "dark" ? "dark" : "light");
  }, [colorScheme, palette.background]);

  useCustomCursor({
    shape: "circle",
    color: hslToHex(palette.foreground),
    enabled:
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      window.self !== window.top,
    injectGlobalStyle: true,
  });

  React.useEffect(() => {
    focusManager.setFocused(AppState.currentState === "active");
    const subscription = AppState.addEventListener("change", (nextState) => {
      focusManager.setFocused(nextState === "active");
      if (nextState === "background") {
        clearVideoThumbnailMemoryCache();
        void clearImageMemoryCache();
      }
    });
    const memorySubscription = AppState.addEventListener(
      "memoryWarning",
      () => {
        clearVideoThumbnailMemoryCache();
        void clearImageMemoryCache();
        queryClient.removeQueries({ type: "inactive" });
      },
    );
    return () => {
      subscription.remove();
      memorySubscription.remove();
    };
  }, []);

  return (
    <KeyboardProvider
      {...(!ANDROID_EDGE_TO_EDGE_NATIVE
        ? { statusBarTranslucent: true, navigationBarTranslucent: true }
        : {})}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className={cn("flex-1 light dark:dark bg-background")}>
          {hasAppBackground && appBackgroundImages ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Image
                source={
                  colorScheme === "dark"
                    ? appBackgroundImages.dark
                    : appBackgroundImages.light
                }
                style={{
                  width: "100%",
                  height: "100%",
                  opacity: colorScheme === "dark" ? 0.3 : 1,
                }}
                contentFit="cover"
                contentPosition="bottom"
                cachePolicy={APP_CONFIG.media.imageCachePolicy}
              />
            </View>
          ) : null}
          <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
          {isChecking ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" />
            </View>
          ) : !hasConfirmedMandatoryUpdate ? (
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: {
                  flex: 1,
                  backgroundColor: "transparent",
                },
                keyboardHandlingEnabled: true,
                headerStyle: {
                  backgroundColor: palette.background,
                },
                headerTintColor: palette.foreground,
                headerTitleStyle: {
                  fontSize: 20,
                  color: palette.foreground,
                },
              }}
            />
          ) : null}
          <Toaster
            duration={1000}
            style={{
              backgroundColor: palette.card,
            }}
          />
          <PortalHost />
          <VideoThumbnailGeneratorHost />
          <UpdateGate />
          <AppMonitorOverlay />
        </View>
      </GestureHandlerRootView>
    </KeyboardProvider>
  );
}

const MOBILE_WEB_TITLE = "Instanct";
const MOBILE_IGNORED_PATHNAMES = ["/", "/index"];

function RootLayout() {
  const pathname = usePathname();
  const { t, i18n: mobileI18n } = useTranslation("common");
  const { colorScheme } = useColorScheme();
  const routeTitles = React.useMemo(
    () => ({
      "/main": t("screens.explore", { defaultValue: MOBILE_WEB_TITLE }),
      "/main/map": t("screens.map", { defaultValue: MOBILE_WEB_TITLE }),
      "/main/activities": t("screens.activities", {
        defaultValue: MOBILE_WEB_TITLE,
      }),
      "/main/menu": t("screens.menu", { defaultValue: MOBILE_WEB_TITLE }),
      "/main/notifications": t("screens.notifications", {
        defaultValue: MOBILE_WEB_TITLE,
      }),
      "/main/chat": t("screens.chat", { defaultValue: MOBILE_WEB_TITLE }),
    }),
    [t, mobileI18n.language],
  );

  useDocumentTitle({
    appName: MOBILE_WEB_TITLE,
    pathname,
    routeTitles,
    ignorePathnames: MOBILE_IGNORED_PATHNAMES,
    enabled: Platform.OS === "web",
  });
  const isPreferenceReady = usePreferencePersistStore((state) => state.isReady);
  const isVersionReady = useVersionPersistStore((state) => state.isReady);
  const monitorConfig = useBootstrapMonitorConfig();
  const layoutConfig = useBootstrapLayoutConfig();
  const chatConfig = useBootstrapChatConfig();
  const navTheme = React.useMemo(() => {
    const baseTheme = NAV_THEME[colorScheme ?? "light"];
    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: "transparent",
      },
    };
  }, [colorScheme]);

  React.useEffect(() => {
    void configureScreenOrientation(APP_CONFIG.orientation);
  }, []);

  return (
    <I18nextProvider i18n={i18n}>
      <ApiProvider value={api as unknown as ApiClient}>
        <PaletteProvider theme={THEME}>
          <ThemeProvider value={navTheme}>
            <PersistQueryClientProvider
              client={queryClient}
              persistOptions={{
                persister: asyncStoragePersister,
                maxAge: 1000 * 60 * 60 * 24,
                dehydrateOptions: {
                  shouldDehydrateQuery,
                },
              }}
            >
              <SafeAreaProvider>
                <AppConfigProvider value={APP_CONFIG}>
                  <MonitorConfigProvider value={monitorConfig}>
                    <LayoutConfigProvider value={layoutConfig}>
                      <ChatConfigProvider value={chatConfig}>
                        <LoaderProvider>
                          <RootLayoutContent
                            isPreferenceReady={isPreferenceReady}
                            isVersionReady={isVersionReady}
                          />
                          <LoaderOverlay />
                        </LoaderProvider>
                      </ChatConfigProvider>
                    </LayoutConfigProvider>
                  </MonitorConfigProvider>
                </AppConfigProvider>
              </SafeAreaProvider>
            </PersistQueryClientProvider>
          </ThemeProvider>
        </PaletteProvider>
      </ApiProvider>
    </I18nextProvider>
  );
}

export default RootLayout;
