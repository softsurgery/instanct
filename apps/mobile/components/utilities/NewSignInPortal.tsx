import React from "react";
import { View, Pressable } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { triggerHaptic } from "@softsurgery/mobile-lib";
import { ShieldAlert } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ApplicationHeader,
  AppHeaderBack,
  StableSafeAreaView,
  StableScrollView,
} from "@softsurgery/mobile-components";
import { Icon, Image, Text } from "@softsurgery/mobile-ui";
import { useApi } from "@softsurgery/contexts";
import { useQuery } from "@tanstack/react-query";
import {
  DeviceDetailsSection,
  type DeviceDetailsData,
} from "@/components/settings/privacy-security/devices/DeviceDetailsSection";
import { useLayoutConfig } from "@softsurgery/contexts";

const TRANSLATION_PREFIX = "screens.new-signin";

interface NewSignInPortalProps {
  className?: string;
  device?: string;
  os?: string;
  location?: string;
  ip?: string;
  time?: string;
  when?: string;
  deviceId?: string;
  fingerprint?: string;
  connectionId?: string;
}

/**
 * "New sign-in" security alert screen, showing where and when the
 * account was accessed using the shared device details block and providing
 * a pressable link to navigate to device management/control.
 */
export const NewSignInPortal = ({
  className,
  device,
  os,
  location,
  ip,
  time,
  when,
  deviceId,
  fingerprint,
  connectionId,
}: NewSignInPortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const { t } = useTranslation("notifications");
  const api = useApi();

  const { data: fetchedDevice } = useQuery({
    queryKey: ["user-device", deviceId],
    queryFn: () => (deviceId ? api.userDevices.getById(deviceId) : null),
    enabled: !!deviceId,
  });

  const { data: fetchedHistory = [] } = useQuery({
    queryKey: ["device-history", deviceId],
    queryFn: () =>
      deviceId ? api.userDeviceHistory.getByDeviceId(deviceId) : [],
    enabled: !!deviceId,
  });

  const targetConnection = React.useMemo(() => {
    if (!fetchedHistory.length) return null;
    if (connectionId) {
      return (
        fetchedHistory.find((c) => c.id === connectionId) || fetchedHistory[0]
      );
    }
    return fetchedHistory[0];
  }, [fetchedHistory, connectionId]);

  const deviceData = React.useMemo<DeviceDetailsData>(
    () => ({
      id: deviceId,
      deviceName: device || fetchedDevice?.deviceName || "Mobile Device",
      os: os || fetchedDevice?.os || "Mobile OS",
      ipAddress: ip || targetConnection?.ipAddress || "",
      location: location || targetConnection?.location || "",
      time:
        time ||
        (targetConnection?.createdAt
          ? new Date(targetConnection.createdAt).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : ""),
      fingerprint: fingerprint || fetchedDevice?.fingerprint,
    }),
    [
      deviceId,
      device,
      os,
      ip,
      location,
      time,
      fingerprint,
      fetchedDevice,
      targetConnection,
    ],
  );

  const handleSecurePress = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    router.push("/main/profile/devices");
  };

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t(`${TRANSLATION_PREFIX}.header`)}
        titleVariant="large"
        reverse
        shortcuts={[
          {
            key: "back",
            render: <AppHeaderBack />,
          },
        ]}
      />

      <StableScrollView className="flex-1 rounded-b-xl">
        <View className="items-center px-6 pt-8 pb-8">
          <Image
            source={require("@/assets/images/new-signin.png")}
            className="w-20 h-20 rounded-2xl bg-card shadow-md border border-border"
          />

          <Text variant="h4" className="text-center mt-4">
            {t(`${TRANSLATION_PREFIX}.title`)}
          </Text>

          <Text className="text-center text-base text-muted-foreground mt-2">
            {t(`${TRANSLATION_PREFIX}.description`)}
          </Text>
        </View>

        <View className="px-5 pb-2">
          <Text className="text-sm font-semibold uppercase tracking-wider">
            {t(`${TRANSLATION_PREFIX}.sections.details`)}
          </Text>
        </View>

        <DeviceDetailsSection
          device={deviceData}
          className="mx-4"
          timeLabel={t(`${TRANSLATION_PREFIX}.details.time`)}
        />

        <Text className="text-base px-4 my-4 leading-relaxed text-destructive">
          {t(`${TRANSLATION_PREFIX}.footnote`)}
        </Text>

        {/* Secure account pressable link taking user to devices control */}
        <View className="items-center px-6 pt-2">
          <Pressable
            accessibilityRole="link"
            onPress={handleSecurePress}
            className="flex-row items-center justify-center gap-2 px-4 active:opacity-70"
          >
            <Icon as={ShieldAlert} size={24} className="text-destructive" />
            <Text className="text-base font-semibold text-destructive">
              {t(`${TRANSLATION_PREFIX}.actions.secure`)}
            </Text>
          </Pressable>
        </View>
      </StableScrollView>
    </StableSafeAreaView>
  );
};
