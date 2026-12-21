import React from "react";
import { Linking, View } from "react-native";
import { type ActionSheetRef } from "react-native-actions-sheet";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Download } from "lucide-react-native";
import { AppActionSheet } from "@softsurgery/mobile-components";
import { Button, Icon, Text } from "@softsurgery/mobile-ui";
import { useApplicationVersionCheck } from "@softsurgery/mobile-hooks";

function isSafeStoreUrl(url: string | null | undefined): url is string {
  if (!url || typeof url !== "string") return false;
  return /^(https|market|itms-apps):\/\//i.test(url.trim());
}

/**
 * Unified update gate built on `AppActionSheet` for both mandatory
 * (`current < minVersion`) and optional (`current < latestVersion`) updates.
 */
export const UpdateGate = () => {
  const { t } = useTranslation("settings");
  const insets = useSafeAreaInsets();
  const sheetRef = React.useRef<ActionSheetRef>(null);

  const {
    hasConfirmedMandatoryUpdate,
    hasSoftUpdateAvailable,
    requiredMinVersion,
    latestVersion,
    storeUrl,
    softUpdateStoreUrl,
    dismissSoftUpdate,
  } = useApplicationVersionCheck();

  const [openUrlError, setOpenUrlError] = React.useState<string | null>(null);

  const mode: "force" | "soft" | null = hasConfirmedMandatoryUpdate
    ? "force"
    : hasSoftUpdateAvailable
      ? "soft"
      : null;

  const isForce = mode === "force";
  const activeStoreUrl = isForce ? storeUrl : softUpdateStoreUrl;
  const targetVersion = isForce ? requiredMinVersion : latestVersion;
  const isStoreConfigured = isSafeStoreUrl(activeStoreUrl);

  React.useEffect(() => {
    setOpenUrlError(null);
    if (mode) {
      sheetRef.current?.show();
    } else {
      sheetRef.current?.hide();
    }
  }, [mode]);

  const handleOpenStore = async () => {
    setOpenUrlError(null);

    if (!isSafeStoreUrl(activeStoreUrl)) {
      setOpenUrlError(
        t(
          "settings.updateGate.urlNotConfigured",
          "The update link for your platform is not available yet.",
        ),
      );
      return;
    }

    const trimmed = activeStoreUrl.trim();
    try {
      const supported = await Linking.canOpenURL(trimmed);
      if (supported) {
        await Linking.openURL(trimmed);
      } else if (/^market:\/\/details\?id=(.+)/i.test(trimmed)) {
        const appId = trimmed.replace(/^market:\/\/details\?id=/i, "");
        await Linking.openURL(
          `https://play.google.com/store/apps/details?id=${appId}`,
        );
      } else {
        setOpenUrlError(
          t(
            "settings.updateGate.urlNotConfigured",
            "Unable to open the store on this device.",
          ),
        );
      }
    } catch {
      setOpenUrlError(
        t(
          "settings.updateGate.urlNotConfigured",
          "Failed to open store link. Please try again.",
        ),
      );
    }
  };

  const title = isForce
    ? t("settings.updateGate.title", "Update Required")
    : t("settings.softUpdate.title", "Update available");

  const description = isForce
    ? t(
        "settings.updateGate.description",
        "A newer version of Instanct is required to continue.",
      )
    : targetVersion
      ? t(
          "settings.softUpdate.descriptionWithVersion",
          "Version {{version}} is now available.",
          { version: targetVersion },
        )
      : t(
          "settings.softUpdate.description",
          "A newer version of Instanct is available.",
        );

  const notice = !isStoreConfigured
    ? t(
        "settings.updateGate.urlNotConfigured",
        "The update link for your platform is not available yet.",
      )
    : openUrlError;

  return (
    <AppActionSheet
      ref={sheetRef}
      closable={!isForce}
      gestureEnabled={!isForce}
      closeOnTouchBackdrop={!isForce}
      closeOnPressBack={!isForce}
      onClose={() => {
        if (mode === "soft") {
          dismissSoftUpdate();
        }
      }}
      statusBarTranslucent
      defaultOverlayOpacity={0.45}
      containerStyle={{
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingLeft: insets.left + 16,
        paddingRight: insets.right + 16,
        paddingTop: 12,
      }}
    >
      <View className="p-4">
        <View className="mb-2 flex-row items-center gap-2">
          <Icon as={Download} size={20} />
          <Text variant="large" className="text-foreground">
            {title}
          </Text>
        </View>

        <Text className="mb-4 mt-1 text-sm text-muted-foreground">
          {description}
        </Text>

        {notice ? (
          <Text className="mb-4 text-xs text-destructive">{notice}</Text>
        ) : null}

        <View className="mt-2 flex-row items-center gap-2">
          <Button
            onPress={handleOpenStore}
            disabled={!isStoreConfigured}
            className="flex-1"
            size="sm"
          >
            <Text className="text-base font-semibold text-primary-foreground">
              {isForce
                ? t("settings.updateGate.updateButton", "Update Now")
                : t("settings.softUpdate.updateButton", "Update")}
            </Text>
          </Button>

          {!isForce ? (
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onPress={() => sheetRef.current?.hide()}
            >
              <Text>{t("settings.softUpdate.laterButton", "Later")}</Text>
            </Button>
          ) : null}
        </View>
      </View>
    </AppActionSheet>
  );
};
