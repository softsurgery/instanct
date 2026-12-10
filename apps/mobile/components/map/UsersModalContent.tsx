import React from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { ChevronRight, X } from "lucide-react-native";
import { Icon, Text } from "@softsurgery/mobile-ui";
import { formatDistanceToNow } from "date-fns";
import { NearbyUser } from "@/types";
import { identifyUser, identifyUserAvatar } from "@softsurgery/um";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";
import { getDateFnsLocale } from "@softsurgery/lib";
import { resolveRefLabel } from "@softsurgery/x-materials";
import { useTranslation } from "react-i18next";

interface ClusterUserRowProps {
  user: NearbyUser;
  onPress: () => void;
}

const ClusterUserRow = ({ user, onPress }: ClusterUserRowProps) => {
  const { t, i18n } = useTranslation("explore");
  const identification = React.useMemo(
    () => identifyUser(user.user),
    [user.user],
  );

  const fallback = React.useMemo(
    () => identifyUserAvatar(user.user),
    [user.user],
  );

  const { jsxArray: profilePictures } = useRNServerImages({
    ids: [user.user?.pictureId],
    fallbacks: [fallback],
    className: "rounded-full",
    imageOptions: { width: 44, height: 44 },
  });

  const subtitle = React.useMemo(() => {
    if (user.user?.industries?.length) {
      return user.user.industries
        .map((i) =>
          i ? resolveRefLabel(i.label, i.extras, i18n.language) : "",
        )
        .filter(Boolean)
        .join(" · ");
    }
    return user.user?.bio?.trim() || null;
  }, [user.user, i18n.language]);

  return (
    <Pressable
      className="flex-row items-center gap-3.5 py-3 px-1 active:opacity-60"
      onPress={onPress}
    >
      <View className="relative">
        <View className="overflow-hidden rounded-full bg-muted">
          {profilePictures[0]}
        </View>
        {user.isOnline && (
          <View className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border border-card" />
        )}
      </View>

      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="text-base font-semibold text-foreground"
        >
          {identification}
        </Text>
        <View className="flex-row items-center gap-1.5 mt-0.5">
          {user.isOnline ? (
            <Text className="text-xs text-emerald-600 font-medium">
              {t("explore.cluster.online")}
            </Text>
          ) : (
            <Text className="text-xs text-muted-foreground">
              {user.updatedAt
                ? formatDistanceToNow(new Date(user.updatedAt), {
                    addSuffix: true,
                    locale: getDateFnsLocale(i18n.language),
                  })
                : t("explore.cluster.offline")}
            </Text>
          )}
          {user.distance != null && (
            <>
              <Text className="text-xs text-muted-foreground">•</Text>
              <Text className="text-xs text-muted-foreground">
                {t("explore.cluster.kmAway", {
                  distance: user.distance.toFixed(2),
                })}
              </Text>
            </>
          )}
        </View>
        {!!subtitle && (
          <Text
            numberOfLines={1}
            className="text-xs text-muted-foreground mt-0.5"
          >
            {subtitle}
          </Text>
        )}
      </View>

      <Icon as={ChevronRight} size={20} className="text-muted-foreground" />
    </Pressable>
  );
};

interface UsersModalContentProps {
  clusterUsers?: NearbyUser[] | null;
  onSelectUser: (user: NearbyUser) => void;
  onClose?: () => void;
}

export const UsersModalContent = ({
  clusterUsers,
  onSelectUser,
  onClose,
}: UsersModalContentProps) => {
  const { t } = useTranslation("explore");
  const { height: screenHeight } = useWindowDimensions();
  const maxListHeight = Math.min(380, Math.round(screenHeight * 0.55));

  return (
    <View className="px-5 pt-2">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-2 px-1">
        <Text className="text-lg font-bold text-foreground">
          {t("explore.cluster.peopleNearby", {
            count: clusterUsers?.length ?? 0,
          })}
        </Text>
      </View>

      {/* Cluster Users List */}
      <ScrollView
        style={{ maxHeight: maxListHeight }}
        showsVerticalScrollIndicator={false}
      >
        {clusterUsers?.map((u) => (
          <ClusterUserRow
            key={u.userId}
            user={u}
            onPress={() => onSelectUser(u)}
          />
        ))}
      </ScrollView>
    </View>
  );
};
