import React from "react";
import { useCurrentUser } from "@softsurgery/um";
import { identifyUser } from "@softsurgery/um";
import { router } from "expo-router";
import { clearAllImageCache, getAppVersionInfo } from "@softsurgery/mobile-lib";
import { isVersionOutdated, useDebounce } from "@softsurgery/lib";
import {
  useApplicationVersionCheck,
  useVersionPersistStore,
} from "@softsurgery/mobile-hooks";
import { version as appPackageVersion } from "~/package.json";
import { ChevronRight, Trash2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  AppHeaderBack,
  ApplicationHeader,
  DestructiveActionSheet,
  StableSafeAreaView,
  StableScrollView,
} from "@softsurgery/mobile-components";
import { SettingRow, SettingRowProps } from "./SettingsRow";
import { useLogout } from "@/hooks/useLogout";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner-native";
import { useApi } from "@softsurgery/contexts";
import { type ActionSheetRef } from "react-native-actions-sheet";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { Separator, Switch, Text } from "@softsurgery/mobile-ui";
import {
  useAppConfig,
  useLayoutConfig,
  useLoader,
  useMonitorConfig,
} from "@softsurgery/contexts";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { shouldShowMobileMonitor } from "@softsurgery/mobile-monitor";

interface SettingsPortalProps {
  className?: string;
}

interface SettingsSection {
  key: string;
  title: string;
  description: string;
  rows: SettingRowProps[];
  showOnDevelopment?: boolean;
}

export const SettingsPortal = ({ className }: SettingsPortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const queryClient = useQueryClient();
  const { t: tSettings } = useTranslation("settings");
  const { installedVersion, platform } = React.useMemo(
    () => getAppVersionInfo(appPackageVersion),
    [],
  );
  const { refetchPolicy } = useApplicationVersionCheck();
  const { setLoading } = useLoader();
  const [isCheckingUpdates, setIsCheckingUpdates] = React.useState(false);
  const [checkUpdateTrigger, setCheckUpdateTrigger] = React.useState(0);
  const { value: debouncedCheckTrigger } = useDebounce(
    checkUpdateTrigger,
    2000,
  );
  const { enabled: monitorEnabled, setEnabled: setMonitorEnabled } =
    useMonitorConfig();
  const {
    media: { imageCachePolicy, imageQuality },
  } = useAppConfig();
  const isAuthenticated = useAuthPersistStore((s) => s.isAuthenticated);
  const { currentUser } = useCurrentUser();
  const isAdmin = [
    currentUser?.roleId,
    currentUser?.role?.id,
    currentUser?.role?.label,
  ].some(
    (value) =>
      typeof value === "string" && value.trim().toLowerCase() === "admin",
  );
  const canShowMonitor = shouldShowMobileMonitor({
    isDev: __DEV__,
    isAuthenticated,
    isAdmin,
  });

  const invalidateImageCache = async () => {
    try {
      await clearAllImageCache();
      toast.success("Image cache invalidated", {
        description: `Cleared cache for policy "${imageCachePolicy}"`,
      });
    } catch {
      toast.error("Failed to clear image cache");
    }
  };

  const { t } = useTranslation("common");
  const logout = useLogout();

  const deleteAccountSheetRef = React.useRef<ActionSheetRef>(null);

  const { mutate: deleteAccount, isPending: isDeleteAccountPending } =
    useMutation({
      mutationFn: () => api.currentUser.remove(),
      onSuccess: () => {
        deleteAccountSheetRef.current?.hide();
        toast.success(tSettings("settings.session.deleteAlert.success"));
        logout();
      },
      onError: (error: ServerErrorResponse) => {
        deleteAccountSheetRef.current?.hide();
        toast.error(tSettings("settings.session.deleteAlert.error"), {
          description: error.response?.data?.message,
        });
      },
    });

  const handleDeleteAccount = () => {
    if (isDeleteAccountPending) return;

    deleteAccountSheetRef.current?.show();
  };

  const handleCheckForUpdates = React.useCallback(async () => {
    if (isCheckingUpdates) return;
    setIsCheckingUpdates(true);
    setLoading(true);

    try {
      useVersionPersistStore.getState().dismissSoftUpdate(null);
      const nextPolicy = await refetchPolicy();

      if (!nextPolicy) {
        toast.error(
          tSettings(
            "settings.info-legal.screens.check-updates.error",
            "Unable to check for updates. Please try again.",
          ),
        );
        return;
      }

      const platformPolicy =
        platform === "ios"
          ? nextPolicy.ios
          : platform === "android"
            ? nextPolicy.android
            : null;

      const latest = platformPolicy?.latestVersion?.trim();
      const min = platformPolicy?.minVersion?.trim();
      const hasUpdate =
        (!!min && isVersionOutdated(installedVersion, min)) ||
        (!!latest && isVersionOutdated(installedVersion, latest));

      if (!hasUpdate) {
        toast.success(
          tSettings(
            "settings.info-legal.screens.check-updates.upToDate",
            "You're up to date",
          ),
          {
            description: tSettings(
              "settings.info-legal.screens.check-updates.upToDateDescription",
              {
                version: installedVersion,
                defaultValue: `Version ${installedVersion} is the latest version.`,
              },
            ),
          },
        );
      }
    } finally {
      setIsCheckingUpdates(false);
      setLoading(false);
    }
  }, [
    isCheckingUpdates,
    setLoading,
    refetchPolicy,
    tSettings,
    platform,
    installedVersion,
  ]);

  const lastHandledCheckRef = React.useRef(0);
  React.useEffect(() => {
    if (
      debouncedCheckTrigger === 0 ||
      debouncedCheckTrigger === lastHandledCheckRef.current
    ) {
      return;
    }
    lastHandledCheckRef.current = debouncedCheckTrigger;
    void handleCheckForUpdates();
  }, [debouncedCheckTrigger, handleCheckForUpdates]);

  const settingsSections: SettingsSection[] = [
    {
      key: "account",
      title: tSettings("settings.account.title"),
      description: tSettings("settings.account.description"),
      rows: [
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.account.screens.profile.title"),
          description: tSettings(
            "settings.account.screens.profile.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/profile/update-profile"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.account.screens.privacy-security.title"),
          description: tSettings(
            "settings.account.screens.privacy-security.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/profile/privacy-security"),
        },
      ],
      showOnDevelopment: false,
    },
    {
      key: "preferences",
      title: tSettings("settings.preferences.title"),
      description: tSettings("settings.preferences.description"),
      rows: [
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.preferences.screens.language.title"),
          description: tSettings(
            "settings.preferences.screens.language.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/language"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.preferences.screens.theme.title"),
          description: tSettings(
            "settings.preferences.screens.theme.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/theme"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings(
            "settings.info-legal.screens.check-updates.title",
            "Check for Updates",
          ),
          description: tSettings(
            "settings.info-legal.screens.check-updates.description",
            "Check if a newer version of Instanct is available",
          ),
          disabled: isCheckingUpdates,
          onPress: () => {
            setLoading(true);
            setCheckUpdateTrigger((prev) => prev + 1);
          },
        },
      ],
      showOnDevelopment: false,
    },
    {
      key: "support",
      title: tSettings("settings.support.title"),
      description: tSettings("settings.support.description"),
      rows: [
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.support.screens.support.title"),
          description: tSettings(
            "settings.support.screens.support.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/support"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.support.screens.report-bug.title"),
          description: tSettings(
            "settings.support.screens.report-bug.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/report-bug"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.support.screens.send-feedback.title"),
          description: tSettings(
            "settings.support.screens.send-feedback.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/send-feedback"),
        },
      ],
      showOnDevelopment: false,
    },
    {
      key: "info",
      title: tSettings("settings.info-legal.title"),
      description: tSettings("settings.info-legal.description"),
      rows: [
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.support.screens.faqs.title"),
          description: tSettings("settings.support.screens.faqs.description"),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/faqs"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings(
            "settings.info-legal.screens.terms-of-service.title",
          ),
          description: tSettings(
            "settings.info-legal.screens.terms-of-service.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/terms"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.info-legal.screens.privacy-policy.title"),
          description: tSettings(
            "settings.info-legal.screens.privacy-policy.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/privacy-policy"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.info-legal.screens.about.title"),
          description: tSettings(
            "settings.info-legal.screens.about.description",
          ),
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/settings/about"),
        },
      ],
      showOnDevelopment: false,
    },
    {
      key: "test",
      title: "Test & Admin tools",
      description: "This is just for development purposes",
      rows: [
        {
          className: "p-1 px-4 mt-1",
          title: "Deep link",
          description: "Test deep linking",
          rightIcon: ChevronRight,
          onPress: () => router.push("/main/test/deep-link-test"),
        },
        {
          className: "p-1 px-4 mt-1",
          title: "Invalidate Queries",
          description: "Invalidate all queries",
          rightIcon: ChevronRight,
          onPress: () => {
            queryClient.invalidateQueries();
            toast.success("Queries invalidated successfully", {
              description: "All queries have been invalidated",
            });
          },
        },
        {
          className: "p-1 px-4 mt-1",
          title: "Invalidate Image Cache",
          description: `Policy: ${imageCachePolicy}, Quality: ${imageQuality}% — tap to clear memory & disk cache`,
          rightIcon: ChevronRight,
          onPress: async () => {
            await invalidateImageCache();
          },
        },
        ...(canShowMonitor
          ? [
              {
                className: "p-1 px-4 mt-1",
                title: "System Monitor",
                description: "Show floating CPU, GPU, and memory metrics",
                rightComponent: (
                  <Switch
                    className="scale-125"
                    checked={monitorEnabled}
                    onCheckedChange={setMonitorEnabled}
                  />
                ),
                onPress: () => setMonitorEnabled(!monitorEnabled),
              },
            ]
          : []),
      ],
      showOnDevelopment: true,
    },
    {
      key: "session",
      title: tSettings("settings.session.title"),
      description: tSettings("settings.session.description"),
      rows: [
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.session.actions.sign-out"),
          description: tSettings(
            "settings.session.actions.sign-out-description",
          ),
          rightIcon: ChevronRight,
          onPress: logout,
        },
        {
          className: "p-1 px-4 mt-1",
          title: tSettings("settings.session.actions.remove-account"),
          description: tSettings(
            "settings.session.actions.remove-account-description",
          ),
          rightIcon: ChevronRight,
          destructive: true,
          disabled: isDeleteAccountPending,
          onPress: handleDeleteAccount,
        },
      ],
      showOnDevelopment: false,
    },
  ].filter((section) => !section.showOnDevelopment || canShowMonitor);

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t("screens.settings.title")}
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
        <View className="flex flex-col">
          <View className="px-4 mb-2">
            <View className="flex flex-col justify-between p-4">
              <View className="flex flex-row justify-between items-center w-full">
                <Text variant="h4">
                  {identifyUser(currentUser) || "Your account"}
                </Text>
              </View>

              <Text variant="muted">
                {tSettings("settings.general.description")}
              </Text>
            </View>
          </View>

          {settingsSections.map((section) => (
            <View key={section.key}>
              <View className="px-8 py-4 bg-card/60 mb-4">
                <Text className="text-lg font-semibold">{section.title}</Text>
                <Text className="text-sm text-muted-foreground mt-1">
                  {section.description}
                </Text>
              </View>

              <View className="px-4 pb-4 flex flex-col">
                {section.rows.map((row, index) => {
                  const isLast = index === section.rows.length - 1;

                  return (
                    <View key={index} className="flex flex-col gap-2">
                      <SettingRow {...row} />
                      {!isLast && <Separator className="mb-2" />}
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
          <Text className="py-6 text-center text-xs text-muted-foreground">
            {tSettings("settings.session.version", {
              version: installedVersion,
            })}
          </Text>
        </View>
      </StableScrollView>

      <DestructiveActionSheet
        ref={deleteAccountSheetRef}
        renderTrigger={false}
        title={tSettings("settings.session.deleteAlert.title")}
        message={tSettings("settings.session.deleteAlert.message")}
        confirmLabel={tSettings("settings.session.deleteAlert.confirm")}
        cancelLabel={tSettings("settings.session.deleteAlert.cancel")}
        confirmIcon={Trash2}
        onConfirm={() => deleteAccount()}
        isPending={isDeleteAccountPending}
      />
    </StableSafeAreaView>
  );
};
