import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { cn } from "@softsurgery/lib";
import { Text } from "@softsurgery/mobile-ui";

export type SessionStatusTab = "all" | "completed" | "terminated";

export interface SessionFilterTabsProps {
  value: SessionStatusTab;
  onChange: (filter: SessionStatusTab) => void;
  className?: string;
}

const FILTER_OPTIONS: SessionStatusTab[] = ["all", "completed", "terminated"];

export const SessionFilterTabs = ({
  value,
  onChange,
  className,
}: SessionFilterTabsProps) => {
  const { t } = useTranslation("explore");

  return (
    <View
      className={cn("flex flex-row items-center gap-2 px-4 py-2", className)}
    >
      {FILTER_OPTIONS.map((option) => {
        const isActive = value === option;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            className={cn(
              "rounded-full px-3.5 py-1.5",
              isActive ? "bg-primary/15" : "bg-transparent",
            )}
          >
            <Text
              className={cn(
                "text-sm font-semibold",
                isActive ? "text-primary" : "text-muted-foreground",
              )}
            >
              {t(`session.welcome.history.filter.tabs.${option}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
