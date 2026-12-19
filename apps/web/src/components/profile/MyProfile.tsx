import React from "react";
import { BaseProfile } from "./BaseProfile";
import { useUserStore } from "@/hooks/stores/useUserStore";
import { useNextAuthCurrentUser } from "@softsurgery/um/hooks/useNextAuthCurrentUser";

interface MyProfileProps {
  className?: string;
}

export const MyProfile = ({ className }: MyProfileProps) => {
  const userStore = useUserStore();
  const { user, isFetchUserPending } = useNextAuthCurrentUser("role");

  React.useEffect(() => {
    if (user) {
      userStore.set("response", user);
      return () => userStore.reset();
    }
  }, [user]);

  return (
    <BaseProfile
      className={className}
      isFetchUserPending={isFetchUserPending}
    />
  );
};
