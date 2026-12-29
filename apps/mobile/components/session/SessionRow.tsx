import React from "react";
import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ChevronRight, Map as MapIcon } from "lucide-react-native";
import { Icon, Text } from "@softsurgery/mobile-ui";
import { cn, dateUtils } from "@softsurgery/lib";
import { SessionStatus } from "@softsurgery/x-materials";
import type { MapSessionPayload, ResponseSessionDto } from "api-client";

interface SessionRowProps {
  session: ResponseSessionDto<MapSessionPayload>;
  objectivesById?: Map<string, string>;
  className?: string;
}

const getObjectiveTitle = (
  session: ResponseSessionDto<MapSessionPayload>,
  objectivesById?: Map<string, string>,
): string | null => {
  const ids = session.payload?.objectives;
  if (!ids || ids.length === 0 || !objectivesById) return null;

  const labels = ids
    .map((id) => objectivesById.get(String(id)))
    .filter((label): label is string => Boolean(label));

  if (labels.length === 0) return null;
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} · ${labels[1]}`;
  return `${labels[0]} · ${labels[1]} +${labels.length - 2}`;
};

const getSessionStatusClasses = (status: SessionStatus) => {
  switch (status) {
    case SessionStatus.ACTIVE:
      return {
        dot: "bg-green-500",
        text: "text-green-600 dark:text-green-400",
      };
    case SessionStatus.SCHEDULED:
      return {
        dot: "bg-primary",
        text: "text-primary",
      };
    case SessionStatus.CANCELLED:
      return {
        dot: "bg-destructive",
        text: "text-destructive",
      };
    default:
      return {
        dot: "bg-muted-foreground",
        text: "text-muted-foreground",
      };
  }
};

export const SessionRow = ({
  session,
  objectivesById,
  className,
}: SessionRowProps) => {
  const { t, i18n } = useTranslation("explore");
  const statusStyle = getSessionStatusClasses(session.status);

  const objectiveTitle = React.useMemo(
    () => getObjectiveTitle(session, objectivesById),
    [session, objectivesById],
  );

  const friendlyDate = React.useMemo(
    () =>
      dateUtils.formatFriendlyDate(
        session.started ?? session.plannedStart ?? session.createdAt,
        i18n.language,
        {
          today: t("session.welcome.history.dates.today"),
          yesterday: t("session.welcome.history.dates.yesterday"),
        },
      ),
    [
      session.started,
      session.plannedStart,
      session.createdAt,
      i18n.language,
      t,
    ],
  );

  const duration = React.useMemo(
    () =>
      dateUtils.formatDuration(
        session.started ?? session.plannedStart,
        session.ended ?? session.plannedEnd,
      ),
    [session.started, session.plannedStart, session.ended, session.plannedEnd],
  );

  const statusLabel = React.useMemo(() => {
    switch (session.status) {
      case SessionStatus.ACTIVE:
        return t("session.welcome.history.status.active");
      case SessionStatus.SCHEDULED:
        return t("session.welcome.history.status.scheduled");
      case SessionStatus.COMPLETED:
        return t("session.welcome.history.status.completed");
      case SessionStatus.CANCELLED:
        return t("session.welcome.history.status.cancelled");
      default:
        return session.status;
    }
  }, [session.status, t]);

  const sessionTitle = session.title?.trim() || null;
  const title = sessionTitle ?? objectiveTitle ?? friendlyDate ?? statusLabel;
  const showDateInMeta = Boolean(sessionTitle || objectiveTitle);
  const metaParts = [showDateInMeta ? friendlyDate : null, duration].filter(
    (part): part is string => Boolean(part),
  );

  return (
    <Pressable
      className={cn(
        "py-3.5 flex-row items-center justify-between active:opacity-60",
        className,
      )}
      onPress={() =>
        router.push({
          pathname: "/main/sessions/details",
          params: {
            session: JSON.stringify(session),
          },
        })
      }
    >
      <View className="flex-row items-center gap-3 flex-1">
        {session.sessionType.includes("Map") ? (
          <View className="bg-primary/10 h-10 w-10 items-center justify-center rounded-full">
            <Icon as={MapIcon} size={18} className="text-foreground" />
          </View>
        ) : (
          <Image
            source={require("~/assets/images/session-list-icon.png")}
            contentFit="cover"
            style={{ width: 40, height: 40, borderRadius: 12 }}
          />
        )}
        <View className="flex-1 gap-0.5 pr-2">
          <Text
            className="font-semibold text-foreground text-sm"
            numberOfLines={1}
          >
            {title}
          </Text>
          <View className="flex-row items-center flex-wrap gap-x-2 gap-y-0.5">
            {metaParts.length > 0 && (
              <Text className="text-xs text-muted-foreground">
                {metaParts.join(" · ")}
              </Text>
            )}
            <View className="flex-row items-center gap-1">
              <View className={cn("h-2 w-2 rounded-full", statusStyle.dot)} />
              <Text className={cn("text-xs font-medium", statusStyle.text)}>
                {statusLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>
      <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
    </Pressable>
  );
};
