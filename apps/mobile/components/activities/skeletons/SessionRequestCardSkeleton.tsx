import { Skeleton } from "@softsurgery/mobile-ui";
import { cn } from "@softsurgery/lib";
import { View } from "react-native";

interface SessionRequestCardSkeletonProps {
  className?: string;
  count: number;
}

export const SessionRequestCardSkeleton = ({
  className,
  count,
}: SessionRequestCardSkeletonProps) => {
  return (
    <View className={cn("flex-1 pt-3", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          className={cn("flex-row items-center gap-3.5 p-3", className)}
        >
          {/* Avatar + direction badge */}
          <View className="relative">
            <Skeleton className="w-[60px] h-[60px] rounded-full" />
            <Skeleton className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-full border-2 border-card" />
          </View>

          {/* Name + status row */}
          <View className="flex-1 gap-1.5">
            <Skeleton className="h-[17px] w-3/5 rounded" />
            <View className="flex-row items-center gap-2 mt-1">
              <Skeleton className="h-3 w-21 rounded" />
              <Skeleton className="h-3 w-21 rounded" />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};
