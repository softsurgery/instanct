import React from "react";
import { cn } from "@softsurgery/lib";
import { Button } from "@softsurgery/ui";
import { Save } from "lucide-react";
import { FormBuilder } from "@softsurgery/form-builder";
import { useReferenceTypesStore } from "@/hooks/stores/useReferenceTypesStore";
import { useUpdateRefTypeFormStructure } from "./useUpdateRefTypeFormStructure";
import { useRefTypes } from "api-client/hooks/content/reference-types/useRefTypes";
import { mapToSelectOptions } from "@softsurgery/form-builder";

interface RefTypeUpdateFormProps {
  className?: string;
  refTypeCallback?: () => void;
  cancelCallback?: () => void;
  isPending?: boolean;
}

export const RefTypeUpdateForm = ({
  className,
  refTypeCallback,
  cancelCallback,
  isPending,
}: RefTypeUpdateFormProps) => {
  const referenceTypesStore = useReferenceTypesStore();
  const { refTypes, isRefTypesPending } = useRefTypes();
  const filtredRefTypes = React.useMemo(
    () =>
      refTypes.filter(
        (refType) => referenceTypesStore.refType?.id !== refType.id,
      ),
    [refTypes],
  );
  const { refTypeUpdateFormStructure } = useUpdateRefTypeFormStructure({
    referenceTypesStore,
    refTypesOptions: mapToSelectOptions({
      data: isRefTypesPending ? [] : filtredRefTypes,
      labelKey: "label",
      valueKey: "id",
    }),
  });

  return (
    <div
      className={cn("flex flex-col flex-1 overflow-hidden gap-2", className)}
    >
      <FormBuilder
        className="mx-auto px-2 h-full flex flex-col flex-1 overflow-auto"
        structure={refTypeUpdateFormStructure}
      />
      <div className="flex gap-2 justify-end px-4 py-3 border-t">
        <Button
          onClick={() => {
            refTypeCallback?.();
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
