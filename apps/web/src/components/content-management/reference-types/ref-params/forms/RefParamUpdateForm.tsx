import React from "react";
import { cn } from "@softsurgery/lib";
import { Button } from "@softsurgery/ui";
import { Save } from "lucide-react";
import { FormBuilder } from "@softsurgery/form-builder";
import { useReferenceTypesStore } from "@/hooks/stores/useReferenceTypesStore";
import { useUpdateRefParamFormStructure } from "./useUpdateRefParamFormStructure";
import { useRefTypes } from "api-client/hooks/content/reference-types/useRefTypes";
import { mapToSelectOptions } from "@softsurgery/form-builder";

interface RefParamUpdateFormProps {
  className?: string;
  refParamCallback?: () => void;
  cancelCallback?: () => void;
  isPending?: boolean;
}

export const RefParamUpdateForm = ({
  className,
  refParamCallback,
  cancelCallback,
  isPending,
}: RefParamUpdateFormProps) => {
  const referenceTypesStore = useReferenceTypesStore();
  const { refTypes, isRefTypesPending } = useRefTypes();
  const { refParamUpdateFormStructure } = useUpdateRefParamFormStructure({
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
        structure={refParamUpdateFormStructure}
      />
      <div className="flex gap-2 justify-end px-4 py-3 border-t">
        <Button
          onClick={() => {
            refParamCallback?.();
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
