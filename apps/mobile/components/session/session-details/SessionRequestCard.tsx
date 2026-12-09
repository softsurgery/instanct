import React from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Text, Icon } from "@softsurgery/mobile-ui";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";
import { identifyUserAvatar, identifyUser } from "@softsurgery/um";
import { cn } from "@softsurgery/lib";
import { RequestStatus, ResponseRequestDto } from "api-client";
import { ArrowDownLeft, ArrowUpRight, ChevronRight } from "lucide-react-native";
import { useColorPalette } from "@softsurgery/mobile-hooks";

interface SessionRequestCardProps {
  className?: string;
  request: ResponseRequestDto;
  isIncoming?: boolean;
  hasLocation?: boolean;
}

const statusColorMap: Record<string, string> = {
  [RequestStatus.Sent]: "#fbbf24",
  [RequestStatus.Accepted]: "#34d399",
  [RequestStatus.Rejected]: "#f87171",
  [RequestStatus.Cancelled]: "#f87171",
};

export const SessionRequestCard: React.FC<SessionRequestCardProps> = ({
  className,
  request,
  hasLocation,
  isIncoming = true,
}) => {
  const sender = request?.session?.user;
  const receiver = request?.receivers?.[0];
  const { palette } = useColorPalette();

  const ids = [sender?.pictureId, receiver?.pictureId];
  const fallbacks = [identifyUserAvatar(sender), identifyUserAvatar(receiver)];

  const { jsxArray: images } = useRNServerImages({
    ids,
    fallbacks,
    className: "rounded-full border border-border",
    imageOptions: { width: 60, height: 60 },
  });

  const statusColor = statusColorMap[request.status ?? ""] ?? "#94a3b8";

  // Incoming => show sender
  // Outgoing => show receiver
  const person = isIncoming ? sender : receiver;
  const personImage = isIncoming ? images?.[0] : images?.[1];
  const subtitle = person?.bio?.trim() || person?.email;

  return (
    <Pressable
      className={cn(
        "flex-row items-center gap-3.5 p-3 active:opacity-75",
        className,
      )}
      onPress={() => {
        router.push({
          pathname: "/main/request/answer",
          params: {
            id: request.id,
            isIncoming: isIncoming ? "1" : "0",
            hasLocation: hasLocation ? "1" : "0",
          },
        });
      }}
    >
      {/* Avatar + direction badge */}
      <View className="relative">
        {personImage}
        <View
          className="absolute -bottom-0.5 -right-0.5 h-6 w-6 items-center justify-center rounded-full border-2 border-card"
          style={{ backgroundColor: statusColor }}
        >
          <Icon
            as={isIncoming ? ArrowDownLeft : ArrowUpRight}
            size={18}
            color="#ffffff"
          />
        </View>
      </View>

      <View className="flex-1">
        <Text
          className="text-base font-semibold text-foreground"
          numberOfLines={1}
        >
          {identifyUser(person)}
        </Text>

        {!!subtitle && (
          <Text
            numberOfLines={1}
            className="mt-0.5 text-[13px] text-muted-foreground"
          >
            {subtitle}
          </Text>
        )}
      </View>
      <Icon as={ChevronRight} size={20} color={palette.foreground} />
    </Pressable>
  );
};
