import React from "react";
import {
  View,
  Linking,
  BackHandler,
  StyleSheet,
  ScrollView,
} from "react-native";
import { Image } from "expo-image";
import { useTranslation } from "react-i18next";
import { Button, Card, Icon, Text } from "@softsurgery/mobile-ui";
import { AlertCircle, Download } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApplicationVersionCheck } from "@softsurgery/mobile-hooks";

export const ForceUpdateGate = () => {
  const { t } = useTranslation("settings");
  const insets = useSafeAreaInsets();
  const { hasConfirmedMandatoryUpdate, storeUrl } =
    useApplicationVersionCheck();

  const [openUrlError, setOpenUrlError] = React.useState<string | null>(null);

  const isStoreConfigured = React.useMemo(() => {
    if (!storeUrl || typeof storeUrl !== "string" || !storeUrl.trim()) {
      return false;
    }
    const trimmed = storeUrl.trim();
    return (
      /^https:\/\//i.test(trimmed) ||
      /^market:\/\//i.test(trimmed) ||
      /^itms-apps:\/\//i.test(trimmed)
    );
  }, [storeUrl]);

  // Prevent hardware back navigation on Android while mandatory update is active
  React.useEffect(() => {
    if (!hasConfirmedMandatoryUpdate) return;

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => true,
    );

    return () => subscription.remove();
  }, [hasConfirmedMandatoryUpdate]);

  if (!hasConfirmedMandatoryUpdate) {
    return null;
  }

  const handleOpenStore = async () => {
    setOpenUrlError(null);

    if (!storeUrl || typeof storeUrl !== "string" || !storeUrl.trim()) {
      setOpenUrlError(
        t(
          "settings.updateGate.urlNotConfigured",
          "The update link for your platform is not available yet. Please check back shortly or contact support.",
        ),
      );
      return;
    }

    const trimmed = storeUrl.trim();
    const isSafeScheme =
      /^https:\/\//i.test(trimmed) ||
      /^market:\/\//i.test(trimmed) ||
      /^itms-apps:\/\//i.test(trimmed);

    if (!isSafeScheme) {
      setOpenUrlError(
        t(
          "settings.updateGate.urlNotConfigured",
          "The update link for your platform is not available yet. Please check back shortly or contact support.",
        ),
      );
      return;
    }

    try {
      const supported = await Linking.canOpenURL(trimmed);
      if (supported) {
        await Linking.openURL(trimmed);
      } else {
        // Fallback for Android market links if market:// is not supported on some custom ROMs
        if (/^market:\/\/details\?id=(.+)/i.test(trimmed)) {
          const appId = trimmed.replace(/^market:\/\/details\?id=/i, "");
          const webUrl = `https://play.google.com/store/apps/details?id=${appId}`;
          await Linking.openURL(webUrl);
        } else {
          setOpenUrlError(
            t(
              "settings.updateGate.urlNotConfigured",
              "Unable to open the store on this device. Please update Instanct manually from your app store.",
            ),
          );
        }
      }
    } catch {
      setOpenUrlError(
        t(
          "settings.updateGate.urlNotConfigured",
          "Failed to open store link. Please try again or visit your app store.",
        ),
      );
    }
  };

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
          zIndex: 999999,
          elevation: 999999,
        },
      ]}
      className="bg-background/95"
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingVertical: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Card className="w-full max-w-sm rounded-3xl border border-border/80 bg-card p-6 shadow-lg">
          <View className="items-center">
            {/* Instanct Logo */}
            <Image
              source={require("~/assets/images/logo.png")}
              style={{ width: 60, height: 60 }}
              contentFit="contain"
            />

            {/* Title & Description */}
            <Text className="text-lg mb-2 text-center font-bold mt-4">
              {t("settings.updateGate.title", "Update Required")}
            </Text>

            <Text
              variant="muted"
              className="mb-5 text-center text-sm leading-relaxed"
            >
              {t(
                "settings.updateGate.description",
                "A newer version of Instanct is required to continue. Please update to the latest version to access the app.",
              )}
            </Text>

            {/* Notice if store URL is not configured yet */}
            {!isStoreConfigured ? (
              <View className="mb-4 w-full flex-row items-start gap-2.5 rounded-2xl border border-border bg-muted/70 p-3.5">
                <Icon
                  as={AlertCircle}
                  size={18}
                  className="mt-0.5 shrink-0 text-muted-foreground"
                />
                <Text className="flex-1 text-xs leading-snug text-muted-foreground">
                  {t(
                    "settings.updateGate.urlNotConfigured",
                    "The update link for your platform is not available yet. Please check back shortly or contact support.",
                  )}
                </Text>
              </View>
            ) : null}

            {/* Error notification if store URL fails to open at runtime */}
            {openUrlError ? (
              <View className="mb-4 w-full flex-row items-start gap-2.5 rounded-2xl border border-destructive/20 bg-destructive/10 p-3.5">
                <Icon
                  as={AlertCircle}
                  size={18}
                  className="mt-0.5 shrink-0 text-destructive"
                />
                <Text className="flex-1 text-xs leading-snug text-destructive">
                  {openUrlError}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Action Button */}
          <View>
            <Button
              size="lg"
              className="h-12 w-full flex-row items-center justify-center gap-2 rounded-2xl"
              onPress={handleOpenStore}
              disabled={!isStoreConfigured}
            >
              <Icon
                as={Download}
                size={18}
                className="text-primary-foreground"
              />
              <Text className="text-base font-bold text-primary-foreground">
                {isStoreConfigured
                  ? t("settings.updateGate.updateButton", "Update Now")
                  : t(
                      "settings.updateGate.linkUnavailable",
                      "Update Link Unavailable",
                    )}
              </Text>
            </Button>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
};
