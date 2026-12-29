import {
  ApplicationHeader,
  StableSafeAreaView,
  StableKeyboardAwareScrollView,
  BottomButtonWrapper,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import {
  FormBuilder,
  mapToSelectOptions,
} from "@softsurgery/mobile-form-builder";
import { router } from "expo-router";
import { View } from "react-native";
import { useExploreFilterFormStructure } from "./useExploreFilterFormStructure";
import { useKeyboardVisible } from "@softsurgery/mobile-hooks";
import { Button, Text } from "@softsurgery/mobile-ui";
import { useIndustries, useObjectives } from "api-client/hooks";
import { useExploreFilterStore } from "@/stores/userExploreFilterStore";
import { useTranslation } from "react-i18next";
import React from "react";
import { toast } from "sonner-native";
import { useLayoutConfig } from "@softsurgery/contexts";

interface UserFilterPortalProps {
  className?: string;
}

export const UserFilterPortal = ({ className }: UserFilterPortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const isKeyboardVisible = useKeyboardVisible();
  const exploreFilterStore = useExploreFilterStore();
  const setFilterStore = useExploreFilterStore((s) => s.set);
  const resetFilterDto = useExploreFilterStore((s) => s.resetDto);

  React.useEffect(() => {
    setFilterStore("dto", structuredClone(useExploreFilterStore.getState().filters));
    return () => {
      resetFilterDto();
    };
  }, [setFilterStore, resetFilterDto]);

  const { t, i18n } = useTranslation("explore");

  const { objectives, isObjectivesSubTypePending } = useObjectives({
    locale: i18n.language,
  });
  const { industries, isIndustriesSubTypePending } = useIndustries({
    locale: i18n.language,
  });

  const handleApplyFilters = () => {
    exploreFilterStore.apply();
    toast.success(t("explore.filter.toasts.filtersApplied"));
    router.back();
  };

  const handleResetFilters = () => {
    exploreFilterStore.reset();
    toast.success(t("explore.filter.toasts.filtersRemoved"));
    router.back();
  };

  const structure = useExploreFilterFormStructure({
    store: exploreFilterStore,
    objectives: mapToSelectOptions({
      data: objectives,
      labelKey: "label",
      valueKey: "id",
    }),
    industries: mapToSelectOptions({
      data: industries,
      labelKey: "label",
      valueKey: "id",
    }),
    isPending: isObjectivesSubTypePending || isIndustriesSubTypePending,
  });

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t("explore.filter.title")}
        titleVariant="large"
        reverse
        shortcuts={[
          {
            key: "back",
            render: <AppHeaderBack />,
          },
        ]}
      />
      <View className="flex-1 rounded-b-xl">
        <StableKeyboardAwareScrollView className="flex-1">
          <View className="px-5 pt-4 pb-2">
            <Text className="text-sm text-muted-foreground leading-relaxed">
              {t("explore.filter.filtersDescription")}
            </Text>
          </View>
          <FormBuilder structure={structure} className="mt-4 px-2" />
        </StableKeyboardAwareScrollView>
      </View>
      {!isKeyboardVisible && (
        <BottomButtonWrapper orientation="horizontal">
          <Button
            variant="outline"
            className="min-h-11 py-2.5 rounded-xl flex-1 min-w-[140px]"
            onPress={handleResetFilters}
          >
            <Text
              className="text-base font-semibold"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t("explore.filter.actions.removeFilters")}
            </Text>
          </Button>
          <Button
            className="min-h-11 py-2.5 rounded-xl flex-1 min-w-[140px]"
            onPress={handleApplyFilters}
          >
            <Text
              className="text-base font-semibold"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t("explore.filter.actions.saveFilters")}
            </Text>
          </Button>
        </BottomButtonWrapper>
      )}
    </StableSafeAreaView>
  );
};
