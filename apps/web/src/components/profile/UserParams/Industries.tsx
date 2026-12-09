import React from "react";
import { cn } from "@softsurgery/lib";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useUserRefParamsStore } from "@/hooks/stores/useUserRefParamsStore";
import {
  Button,
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@softsurgery/ui";
import { Spinner } from "@softsurgery/components";
import { useIndustriesTree as useIndustries } from "api-client/hooks/content/reference-types/useIndustriesTree";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Save, Tag } from "lucide-react";

interface IndustriesProps {
  className?: string;
  userId: string;
}

interface IndustryOption {
  value: number;
  label: string;
}

interface IndustryGroup {
  value: string;
  items: IndustryOption[];
}

const MAX_INDUSTRIES = 5;

export const Industries = ({ className, userId }: IndustriesProps) => {
  const { industries: selectedIndustries, set } = useUserRefParamsStore();
  const { t } = useTranslation("user-management");
  const { t: tCommon } = useTranslation("common");
  const anchorRef = useComboboxAnchor();

  const { industries: treeData, isIndustriesPending } = useIndustries();

  const allGroupedItems = React.useMemo<IndustryGroup[]>(
    () =>
      treeData
        .map((group) => ({
          value: group.label,
          items: (group.children ?? []).map((child) => ({
            value: Number(child.value),
            label: child.label,
          })),
        }))
        .filter((group) => group.items.length > 0),
    [treeData],
  );

  const allOptions = React.useMemo(
    () => allGroupedItems.flatMap((group) => group.items),
    [allGroupedItems],
  );

  const selectedSet = React.useMemo(
    () => new Set(selectedIndustries),
    [selectedIndustries],
  );

  const availableGroupedItems = React.useMemo<IndustryGroup[]>(
    () =>
      allGroupedItems
        .map((group) => ({
          value: group.value,
          items: group.items.filter((item) => !selectedSet.has(item.value)),
        }))
        .filter((group) => group.items.length > 0),
    [allGroupedItems, selectedSet],
  );

  const selectedItems = React.useMemo(
    () =>
      selectedIndustries.map((id) => {
        const match = allOptions.find((opt) => opt.value === id);
        return match ?? { value: id, label: String(id) };
      }),
    [allOptions, selectedIndustries],
  );

  const { mutate: updateIndustries, isPending: isMutationPending } =
    useMutation({
      mutationFn: async (industryIds: number[]) =>
        api.admin.user.updateIndustries(userId, industryIds),
      onSuccess: () => {
        toast.success(
          t(
            "userManagement.inspect.career.ref-params.industry.messages.updatedSuccess",
          ),
        );
      },
      onError: (error) => {
        toast.error(error.message || t("messages.updateFailed"));
      },
    });

  const handleSave = () => {
    updateIndustries(selectedIndustries);
  };

  const isPending = isIndustriesPending || isMutationPending;
  const isMaxReached = selectedIndustries.length >= MAX_INDUSTRIES;

  return (
    <section className={cn("flex flex-col gap-5 w-full", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Tag className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold text-foreground">
            {t("userManagement.inspect.career.ref-params.industry.title")}
          </h2>
        </div>
        <Button onClick={handleSave} disabled={isPending} size="sm">
          <Save className="h-4 w-4" />
          {tCommon("common.buttons.save")}
          <Spinner show={isMutationPending} />
        </Button>
      </div>

      <Combobox
        items={availableGroupedItems}
        multiple
        disabled={isPending}
        value={selectedItems}
        onValueChange={(nextItems: IndustryOption[]) => {
          const nextValues = (nextItems ?? []).map((item) => item.value);
          if (nextValues.length > MAX_INDUSTRIES) {
            return;
          }
          set("industries", nextValues);
        }}
        isItemEqualToValue={(item: IndustryOption, selected: IndustryOption) =>
          item.value === selected.value
        }
        itemToStringLabel={(item: IndustryOption) => item?.label ?? ""}
      >
        <ComboboxChips ref={anchorRef} className="w-full">
          <ComboboxValue>
            {(values: IndustryOption[]) => (
              <>
                {(values ?? []).map((item) => (
                  <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
                ))}
                <ComboboxChipsInput
                  disabled={isPending}
                  placeholder={
                    !values || values.length === 0
                      ? t(
                          "userManagement.inspect.career.ref-params.industry.placeholder",
                        )
                      : undefined
                  }
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchorRef}>
          <ComboboxEmpty>{tCommon("common.table.noResults")}</ComboboxEmpty>
          <ComboboxList>
            {(group: IndustryGroup) => (
              <ComboboxGroup key={group.value} items={group.items}>
                <ComboboxLabel>{group.value}</ComboboxLabel>
                <ComboboxCollection>
                  {(item: IndustryOption) => (
                    <ComboboxItem
                      key={item.value}
                      value={item}
                      disabled={isPending || isMaxReached}
                    >
                      {item.label}
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </section>
  );
};
