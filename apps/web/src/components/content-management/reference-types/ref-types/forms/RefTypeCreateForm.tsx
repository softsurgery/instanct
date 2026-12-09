import React from "react";
import { cn } from "@softsurgery/lib";
import { Button } from "@softsurgery/ui";
import { Save } from "lucide-react";
import { FormBuilder } from "@softsurgery/form-builder";
import { useReferenceTypesStore } from "@/hooks/stores/useReferenceTypesStore";
import { useCreateRefTypeFormStructure } from "./useCreateRefTypeFormStructure";
import { useRefTypes } from "api-client/hooks/content/reference-types/useRefTypes";
import { mapToSelectOptions } from "@softsurgery/form-builder";

interface RefTypeCreateFormProps {
  className?: string;
  refTypeCallback?: () => void;
  cancelCallback?: () => void;
  isPending?: boolean;
}

export const RefTypeCreateForm = ({
  className,
  refTypeCallback,
  cancelCallback,
  isPending,
}: RefTypeCreateFormProps) => {
  const referenceTypesStore = useReferenceTypesStore();
  const { refTypes, isRefTypesPending } = useRefTypes();

  const { refTypeCreateFormStructure } = useCreateRefTypeFormStructure({
    referenceTypesStore,
    refTypesOptions: mapToSelectOptions({
      data: isRefTypesPending ? [] : refTypes,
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
        structure={refTypeCreateFormStructure}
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
