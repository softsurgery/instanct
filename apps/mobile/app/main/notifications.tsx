import { NotificationsPortal } from "@softsurgery/notification-materials/mobile";
import { useNotificationContext } from "@softsurgery/notification-materials/mobile";

export default function Screen() {
  const { resetCount } = useNotificationContext();
  return <NotificationsPortal resetCount={resetCount} />;
}
