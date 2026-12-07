import { useDialog } from "@softsurgery/components";
import { Spinner } from "@softsurgery/components";
import { Button } from "@softsurgery/ui";
import { useTranslation } from "react-i18next";

interface UserDestroyDialogProps {
  userFullname?: string;
  destroyUser?: () => void;
  isDestroyPending?: boolean;
}

export const useUserDestroyDialog = ({
  userFullname,
  destroyUser,
  isDestroyPending,
}: UserDestroyDialogProps) => {
  const { t } = useTranslation("user-management");
  const { t: tCommon } = useTranslation("common");
  const {
    DialogFragment: destroyUserDialog,
    openDialog: openDestroyUserDialog,
    closeDialog: closeDestroyUserDialog,
  } = useDialog({
    title: (
      <div className="leading-normal">
        {t("userManagement.dialogs.destroyUserTitle")}{" "}
        <span className="font-light">{userFullname}</span> ?
      </div>
    ),
    description: (
      <div>{t("userManagement.dialogs.destroyUserDescription")}</div>
    ),
    children: (
      <div>
        <div className="flex gap-2 justify-end">
          <Button
            variant={"destructive"}
            onClick={() => {
              destroyUser?.();
              closeDestroyUserDialog();
            }}
          >
            {t("userManagement.page.destroyUser")}
            <Spinner show={isDestroyPending} />
          </Button>
          <Button
            variant={"secondary"}
            onClick={() => {
              closeDestroyUserDialog();
            }}
          >
            {tCommon("common.buttons.cancel")}
          </Button>
        </div>
      </div>
    ),
    className: "w-[500px]",
  });

  return {
    destroyUserDialog,
    openDestroyUserDialog,
    closeDestroyUserDialog,
  };
};
