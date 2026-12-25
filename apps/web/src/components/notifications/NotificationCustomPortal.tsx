import React from "react";
import { useBreadcrumb, useIntro, useUI } from "@softsurgery/contexts";
import {
  NotificationsPortal,
  useNotificationContext,
} from "@softsurgery/notification-materials/web";
import { Button } from "@softsurgery/ui";
import { useNextAuthCurrentUser } from "@softsurgery/um/hooks/useNextAuthCurrentUser";
import { CheckCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

export function NotificationCustomPortal() {
  const { user } = useNextAuthCurrentUser();
  const { t, ready } = useTranslation("notifications");
  const { setRoutes, clearRoutes } = useBreadcrumb();
  const { setIntro, clearIntro, setFloating, clearFloating } = useIntro();
  const {
    setEnableContainer,
    clearEnableContainer,
    setEnableMainOverflow,
    clearEnableMainOverflow,
  } = useUI();
  const { count, resetCount } = useNotificationContext();

  React.useEffect(() => {
    setRoutes?.([
      {
        title: t("notifications.name"),
        href: "/notifications",
      },
    ]);
    setIntro?.(t("notifications.name"), t("notifications.description"));
    setEnableContainer?.(false);
    setEnableMainOverflow?.(true);
    return () => {
      clearRoutes?.();
      clearIntro?.();
      clearFloating?.();
      clearEnableContainer?.();
      clearEnableMainOverflow?.();
    };
  }, [
    ready,
    t,
    setRoutes,
    clearRoutes,
    setIntro,
    clearIntro,
    clearFloating,
    setEnableContainer,
    clearEnableContainer,
    setEnableMainOverflow,
    clearEnableMainOverflow,
  ]);

  React.useEffect(() => {
    setFloating?.(
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={count === 0}
        onClick={() => resetCount()}
      >
        <CheckCheck className="mr-2 h-4 w-4" />
        {t("notifications.markAllAsRead", {
          defaultValue: "Mark all as read",
        })}
      </Button>,
    );
  }, [setFloating, count, resetCount, t]);

  if (!user) return null;

  return (
    <div className="flex flex-col">
      <NotificationsPortal
        entrySize="lg"
        showHeader={false}
        resetCount={resetCount}
        className="w-full overflow-visible rounded-none border-0"
        listClassName="overflow-visible px-0 py-2"
      />
    </div>
  );
}
