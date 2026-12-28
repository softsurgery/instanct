import React from "react";
import {
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import type { ActionSheetRef } from "react-native-actions-sheet";
import { useTranslation } from "react-i18next";
import { SlidersHorizontal, X } from "lucide-react-native";
import { cn, type DateRange } from "@softsurgery/lib";
import { AppActionSheet } from "@softsurgery/mobile-components";
import {
  FieldVariant,
  FormBuilder,
  type DateFieldProps,
  type Field,
  type FormStructure,
} from "@softsurgery/mobile-form-builder";
import { Button, Icon, Text } from "@softsurgery/mobile-ui";

export interface SessionFiltersSheetProps {
  value: DateRange;
  onChange: (next: DateRange) => void;
  className?: string;
}

const DEFAULT_MIN_YEAR = new Date().getFullYear() - 5;

function normalizeDateRange(range: DateRange): DateRange {
  if (range.from && range.to && range.from.getTime() > range.to.getTime()) {
    return { from: range.to, to: range.from };
  }
  return range;
}

export const SessionFiltersSheet = ({
  value,
  onChange,
  className,
}: SessionFiltersSheetProps) => {
  const { t } = useTranslation("explore");
  const sheetRef = React.useRef<ActionSheetRef>(null);
  const { height: windowHeight } = useWindowDimensions();
  const [draft, setDraft] = React.useState<DateRange>(value);

  const activeCount = value.from || value.to ? 1 : 0;
  const hasActiveFilters = activeCount > 0;
  const maxContentHeight = Math.round(windowHeight * 0.72);

  const structure = React.useMemo<FormStructure>(() => {
    const fromField: Field<DateFieldProps> = {
      id: "dateFrom",
      label: t("session.welcome.history.filter.dateFrom.label"),
      placeholder: t("session.welcome.history.filter.dateFrom.placeholder"),
      variant: FieldVariant.DATE,
      required: false,
      props: {
        value: draft.from ?? undefined,
        minYear: DEFAULT_MIN_YEAR,
        maxYear: "current",
        onDateChange: (date) => {
          setDraft((prev) => ({ from: date ?? null, to: prev.to }));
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
        value: draft.to ?? undefined,
        minYear: DEFAULT_MIN_YEAR,
        maxYear: "current",
        onDateChange: (date) => {
          setDraft((prev) => ({ from: prev.from, to: date ?? null }));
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
  }, [draft, t]);

  const openSheet = () => {
    setDraft(value);
    sheetRef.current?.show();
  };

  const handleApply = () => {
    onChange(normalizeDateRange(draft));
    sheetRef.current?.hide();
  };

  const handleClear = () => {
    const empty: DateRange = { from: null, to: null };
    setDraft(empty);
    onChange(empty);
    sheetRef.current?.hide();
  };

  return (
    <>
      <View className={cn("flex-row items-center gap-1", className)}>
        <Pressable
          onPress={openSheet}
          className={cn(
            "flex-row items-center gap-1.5 rounded-full px-3 py-1.5 border",
            hasActiveFilters
              ? "bg-primary/15 border-primary/30"
              : "bg-transparent border-border",
          )}
        >
          <Icon
            as={SlidersHorizontal}
            size={14}
            className={
              hasActiveFilters ? "text-primary" : "text-muted-foreground"
            }
          />
          <Text
            className={cn(
              "text-sm font-semibold",
              hasActiveFilters ? "text-primary" : "text-muted-foreground",
            )}
            numberOfLines={1}
          >
            {t("session.welcome.history.filter.trigger")}
          </Text>
          {hasActiveFilters ? (
            <>
              <View className="h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1">
                <Text className="text-[10px] font-bold text-primary-foreground">
                  {activeCount}
                </Text>
              </View>
              <Pressable
                onPress={handleClear}
                hitSlop={8}
                className="ml-0.5 rounded-full p-0.5"
              >
                <Icon as={X} size={13} className="text-primary" />
              </Pressable>
            </>
          ) : null}
        </Pressable>
      </View>

      <AppActionSheet
        ref={sheetRef}
        gestureEnabled
        containerStyle={{
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          paddingHorizontal: 16,
          paddingTop: 12,
          maxHeight: Math.round(windowHeight * 0.88),
        }}
      >
        <View className="gap-3 pb-2">
          <View className="gap-0.5 px-1">
            <Text className="text-lg font-bold text-foreground">
              {t("session.welcome.history.filter.title")}
            </Text>
            <Text className="text-sm text-muted-foreground">
              {t("session.welcome.history.filter.description")}
            </Text>
          </View>

          <ScrollView
            style={{ maxHeight: maxContentHeight, flexGrow: 0 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <FormBuilder structure={structure} />
          </ScrollView>

          <View className="flex-row items-center gap-3 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 rounded-xl"
              onPress={handleClear}
            >
              <Text className="font-semibold">
                {t("session.welcome.history.filter.clear")}
              </Text>
            </Button>
            <Button
              size="sm"
              className="flex-1 rounded-xl"
              onPress={handleApply}
            >
              <Text className="font-semibold">
                {t("session.welcome.history.filter.apply")}
              </Text>
            </Button>
          </View>
        </View>
      </AppActionSheet>
    </>
  );
};
