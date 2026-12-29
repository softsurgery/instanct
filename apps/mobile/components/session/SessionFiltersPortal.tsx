import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  ApplicationHeader,
  AppHeaderBack,
  BottomButtonWrapper,
  StableKeyboardAwareScrollView,
  StableSafeAreaView,
} from "@softsurgery/mobile-components";
import {
  FieldVariant,
  FormBuilder,
  type DateFieldProps,
  type Field,
  type FormStructure,
} from "@softsurgery/mobile-form-builder";
import { useKeyboardVisible } from "@softsurgery/mobile-hooks";
import { Button, Text } from "@softsurgery/mobile-ui";
import { useLayoutConfig } from "@softsurgery/contexts";
import { useSessionFilterStore } from "@/stores/useSessionFilterStore";

interface SessionFiltersPortalProps {
  className?: string;
}

const DEFAULT_MIN_YEAR = new Date().getFullYear() - 5;

export const SessionFiltersPortal = ({
  className,
}: SessionFiltersPortalProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const isKeyboardVisible = useKeyboardVisible();
  const { t } = useTranslation("explore");
  const dto = useSessionFilterStore((s) => s.dto);
  const setDraftDateRange = useSessionFilterStore((s) => s.setDraftDateRange);
  const apply = useSessionFilterStore((s) => s.apply);
  const resetDto = useSessionFilterStore((s) => s.resetDto);
  const reset = useSessionFilterStore((s) => s.reset);

  React.useEffect(() => {
    resetDto();
    return () => {
      resetDto();
    };
  }, [resetDto]);

  const structure = React.useMemo<FormStructure>(() => {
    const fromField: Field<DateFieldProps> = {
      id: "dateFrom",
      label: t("session.welcome.history.filter.dateFrom.label"),
      placeholder: t("session.welcome.history.filter.dateFrom.placeholder"),
      variant: FieldVariant.DATE,
      required: false,
      props: {
        value: dto.dateRange.from ?? undefined,
        minYear: DEFAULT_MIN_YEAR,
        maxYear: "current",
        onDateChange: (date) => {
          setDraftDateRange({ from: date ?? null, to: dto.dateRange.to });
        },
      },
    };

    const toField: Field<DateFieldProps> = {
      id: "dateTo",
      label: t("session.welcome.history.filter.dateTo.label"),
      placeholder: t("session.welcome.history.filter.dateTo.placeholder"),
      variant: FieldVariant.DATE,
      required: false,
      props: {
        value: dto.dateRange.to ?? undefined,
        minYear: DEFAULT_MIN_YEAR,
        maxYear: "current",
        onDateChange: (date) => {
          setDraftDateRange({ from: dto.dateRange.from, to: date ?? null });
        },
      },
    };

    return {
      title: t("session.welcome.history.filter.title"),
      fieldsets: [
        {
          title: t("session.welcome.history.filter.dateSection"),
          rows: [
            { id: 1, fields: [fromField] },
            { id: 2, fields: [toField] },
          ],
        },
      ],
    };
  }, [dto.dateRange, setDraftDateRange, t]);

  const handleApply = () => {
    apply();
    router.back();
  };

  const handleReset = () => {
    reset();
    router.back();
  };

  return (
    <StableSafeAreaView classNames={safeAreaClassNames} className={className}>
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t("session.welcome.history.filter.title")}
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
              {t("session.welcome.history.filter.description")}
            </Text>
          </View>
          <FormBuilder structure={structure} className="mt-4 px-2" />
        </StableKeyboardAwareScrollView>
      </View>
      {!isKeyboardVisible && (
        <BottomButtonWrapper orientation="horizontal">
          <Button
            variant="outline"
            className="min-h-11 py-2.5 px-5 rounded-xl shrink-0"
            onPress={handleReset}
          >
            <Text
              className="text-base font-semibold"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t("session.welcome.history.filter.clear")}
            </Text>
          </Button>
          <Button
            className="min-h-11 py-2.5 rounded-xl flex-1"
            onPress={handleApply}
          >
            <Text
              className="text-base font-semibold"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t("session.welcome.history.filter.apply")}
            </Text>
          </Button>
        </BottomButtonWrapper>
      )}
    </StableSafeAreaView>
  );
};
