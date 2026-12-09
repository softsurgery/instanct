import { setAndroidNavigationBar } from "@softsurgery/mobile-components/lib/android-navigation-bar";
import { usePreferencePersistStore } from "@softsurgery/hooks";
import { useQueryParam } from "@softsurgery/mobile-hooks";
import { router } from "expo-router";
import { useColorScheme } from "nativewind";
import React from "react";
import { useTranslation } from "react-i18next";
import { Platform, Appearance, View } from "react-native";
import * as Localization from "expo-localization";

export default function Page() {
  const { i18n } = useTranslation();
  const { setColorScheme } = useColorScheme();
  const { isReady, theme, language } = usePreferencePersistStore();
  const resolvedTheme = useQueryParam("theme", theme);
  const resolvedLanguage = useQueryParam("lang", language);

  const hasBootstrapped = React.useRef(false);

  React.useEffect(() => {
    if (!isReady || hasBootstrapped.current) return;
    hasBootstrapped.current = true;

    if (resolvedTheme !== theme) {
      usePreferencePersistStore.getState().setTheme(resolvedTheme);
    }
    if (resolvedLanguage !== language) {
      usePreferencePersistStore.getState().setLanguage(resolvedLanguage);
    }

    setColorScheme(resolvedTheme);
    if (Platform.OS === "android") {
      const activeTheme =
        resolvedTheme === "system"
          ? (Appearance.getColorScheme() ?? "light")
          : resolvedTheme;
      setAndroidNavigationBar(activeTheme === "dark" ? "dark" : "light");
    }

    let lang = resolvedLanguage;
    if (lang === "system") {
      lang =
        (Localization.getLocales()[0]?.languageCode as "en" | "fr" | "ar") ||
        "en";
    }
    void i18n.changeLanguage(lang);
    router.replace("/main");
  }, [
    isReady,
    theme,
    resolvedTheme,
    language,
    resolvedLanguage,
    setColorScheme,
    i18n,
  ]);

  return <View className="flex-1" />;
}
