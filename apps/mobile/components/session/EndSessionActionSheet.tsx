import React from "react";
import { type ActionSheetRef } from "react-native-actions-sheet";
import { View } from "react-native";
import { Text } from "@softsurgery/mobile-ui";
import { ThreeDotsActionSheet } from "@softsurgery/mobile-components";
import { Power, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";

interface EndSessionActionSheetProps {
  onConfirm: () => void;
  onClose: () => void;
  isPending: boolean;
}

export const EndSessionActionSheet = React.forwardRef<
  ActionSheetRef,
  EndSessionActionSheetProps
>(({ onConfirm, onClose, isPending }, ref) => {
  const { t } = useTranslation("explore");

  return (
    <ThreeDotsActionSheet
      ref={ref}
      renderTrigger={false}
      onClose={onClose}
      customContent={
        <View className="px-6 pt-2">
          <Text variant="large" className="mb-1 text-foreground">
            {t("session.manage.actionSheet.title")}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {t("session.manage.actionSheet.message")}
          </Text>
        </View>
      }
      options={[
        {
          label: t("session.manage.actionSheet.confirm"),
          icon: Power,
          destructive: true,
          disabled: isPending,
          onPress: onConfirm,
        },
        {
          label: t("session.manage.actionSheet.cancel"),
          icon: X,
          disabled: isPending,
          onPress: onClose,
        },
      ]}
    />
  );
});

EndSessionActionSheet.displayName = "EndSessionActionSheet";
