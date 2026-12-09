import React from "react";
import { cn } from "@softsurgery/lib";

export interface MetaChipProps {
  icon?: React.ComponentType<{ className?: string }>;
  label: React.ReactNode;
  className?: string;
  iconClassName?: string;
  labelClassName?: string;
}

/** Compact pill badge with an optional leading icon and label. */
export function MetaChip({
  icon: IconComponent,
  label,
  className,
  iconClassName,
  labelClassName,
}: MetaChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground",
        className,
      )}
    >
      {IconComponent && (
        <IconComponent className={cn("h-3 w-3 text-primary", iconClassName)} />
      )}
      <span className={labelClassName}>{label}</span>
    </span>
  );
}
