import React from "react";
import { cn } from "@softsurgery/lib";
import { useRoleStore } from "@/hooks/stores/useRoleStore";
import { usePermissions } from "@softsurgery/um";
import { useCreateRoleFormStructure } from "./useCreateRoleFormStructure";
import { Button } from "@softsurgery/ui";
import { Save } from "lucide-react";
import { FormBuilder } from "@softsurgery/form-builder";

interface RoleFormProps {
  className?: string;
  roleCallback?: () => void;
  cancelCallback?: () => void;
  isPending?: boolean;
}

export const RoleCreateForm = ({
  className,
  roleCallback,
  cancelCallback,
  isPending,
}: RoleFormProps) => {
  const roleStore = useRoleStore();
  const { permissions } = usePermissions();
  const { roleCreateFormStructure } = useCreateRoleFormStructure({
    roleStore,
    permissions: permissions,
  });

  return (
    <div
      className={cn("flex flex-col flex-1 overflow-hidden gap-2", className)}
    >
      <FormBuilder
        className="mx-auto px-2 h-full flex flex-col flex-1 overflow-auto"
        structure={roleCreateFormStructure}
      />
      <div className="flex gap-2 justify-end px-4 py-3 border-t">
        <Button
          onClick={() => {
            roleCallback?.();
          }}
          disabled={isPending}
        >
          <Save />
          Save
        </Button>
        <Button
          variant={"secondary"}
          onClick={() => {
            cancelCallback?.();
          }}
          disabled={isPending}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
};
