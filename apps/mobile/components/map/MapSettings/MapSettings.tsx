import React from "react";
import { cn } from "@softsurgery/lib";
import { useMapStore } from "api-client/hooks/stores/useMapStore";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import {
  ApplicationHeader,
  AppHeaderBack,
  BottomButtonWrapper,
  StableSafeAreaView,
} from "@softsurgery/mobile-components";
import { Button, Text } from "@softsurgery/mobile-ui";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
import { useMutation } from "@tanstack/react-query";
import { useApi } from "@softsurgery/contexts";
import { toast } from "sonner-native";
import { useMapSettingsFormStructure } from "./useMapSettingsFormStructure";
import { useLayoutConfig } from "@softsurgery/contexts";

interface MapSettingsProps {
  className?: string;
}

export const MapSettings = ({ className }: MapSettingsProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const { t } = useTranslation("settings");
  const mapStore = useMapStore();
  const setMapStore = useMapStore((s) => s.set);
  const setNestedMapStore = useMapStore((s) => s.setNested);

  React.useEffect(() => {
    const initialSettings = useMapStore.getState().settings;
    setMapStore("draftSettings", initialSettings);
    return () => {
      // Reset draft settings when unmounting the component
      const currentSettings = useMapStore.getState().settings;
      setNestedMapStore("draftSettings.radius", currentSettings.radius);
      setNestedMapStore(
        "draftSettings.showUsernames",
        currentSettings.showUsernames,
      );
    };
  }, [setMapStore, setNestedMapStore]);

  const {
    mutate: updateMapConfiguration,
    isPending: isUpdateMapConfigurationPending,
  } = useMutation({
    mutationFn: async () => {
      await api.currentUser.updateMapConfiguration({
        radius: mapStore.draftSettings.radius,
        showUsernames: mapStore.draftSettings.showUsernames,
      });
    },
    onSuccess: () => {
      mapStore.setNested("settings.radius", mapStore.draftSettings.radius);
      mapStore.setNested(
        "settings.showUsernames",
        mapStore.draftSettings.showUsernames,
      );
      mapStore.set("nearbyUsers", []);
      toast.success(t("map-settings.toasts.updated"), {
        description: t("map-settings.toasts.updated-description"),
      });
      router.push("/main/(tabs)/map");
    },
  });

  const { sections } = useMapSettingsFormStructure({
    isPending: isUpdateMapConfigurationPending,
  });

  const handleMapConfigurationUpdate = () => {
    updateMapConfiguration();
  };

  return (
    <StableSafeAreaView
      classNames={safeAreaClassNames}
      className={cn(className)}
    >
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t("map-settings.title")}
        titleVariant="large"
        reverse
        shortcuts={[
          {
            key: "back",
            render: <AppHeaderBack />,
          },
        ]}
      />
      <ScrollView className="flex-1 rounded-b-xl">
        <View className="flex flex-col">
          {sections.map((section) => (
            <View key={section.key}>
              <View className="px-8 py-4 bg-card/60 mb-4">
                <Text className="text-lg font-semibold">{section.title}</Text>
                <Text className="text-sm text-muted-foreground mt-1">
                  {section.description}
                </Text>
              </View>

              <View className="px-4 pb-4 flex flex-col">
                <FormBuilder structure={section.structure} />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <BottomButtonWrapper>
        <Button
          size="sm"
          variant="default"
          className="rounded-xl"
          onPress={() => {
            handleMapConfigurationUpdate();
          }}
          disabled={isUpdateMapConfigurationPending}
        >
          <Text className="text-md font-bold">
            {isUpdateMapConfigurationPending
              ? t("map-settings.actions.update-map-config-pending")
              : t("map-settings.actions.update-map-config")}
          </Text>
        </Button>
      </BottomButtonWrapper>
    </StableSafeAreaView>
  );
};
