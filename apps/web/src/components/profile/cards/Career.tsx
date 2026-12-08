import { useUserStore } from "@/hooks/stores/useUserStore";
import { Experience } from "../experience/Experience";
import { Education } from "../education/Education";
import { Industries } from "../UserParams/Industries";
import React from "react";

interface CareerProps {
  className?: string;
}

export const Career = ({ className }: CareerProps) => {
  const userStore = useUserStore();
  const user = React.useMemo(() => userStore.response, [userStore.response]);

  return (
    <div className="mb-10 flex flex-col gap-8">
      <div className={className}>
        {user?.id && <Experience userId={user.id} className="w-full" />}
      </div>

      <div className={className}>
        {user?.id && <Education userId={user.id} className="w-full" />}
      </div>

      <div className="flex justify-evenly gap-5">
        {user?.id && <Industries className="w-full" userId={user.id} />}
      </div>
    </div>
  );
};
