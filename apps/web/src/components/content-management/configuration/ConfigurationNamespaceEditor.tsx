import React from "react";
import { Button, Input, Label, cn } from "@softsurgery/ui";
import { useFooter } from "@softsurgery/contexts";
import { useConfigStore } from "@/hooks/stores/userConfigStore";
import _ from "lodash";
import { ConfigurationInput } from "./ConfigurationInput";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { RotateCcw, Save, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ResponseConfigurationNamespaceDto } from "api-client";
import { ParamVariant } from "@softsurgery/x-materials";

interface ConfigurationNamespaceEditorProps {
  namespace: ResponseConfigurationNamespaceDto;
  onUpdated: () => void;
  footerExtraActions?: React.ReactNode;
  className?: string;
}

/**
 * Shared editor for a configuration namespace's parameters, supporting search,
 * grouped inputs, and reset/save footer actions.
 */
export function ConfigurationNamespaceEditor({
  namespace,
  onUpdated,
  footerExtraActions,
  className,
}: ConfigurationNamespaceEditorProps) {
  const { t } = useTranslation("content-management");
  const { setContent, clearContent } = useFooter();
  const originalValuesRef = React.useRef<{ id: number; value: string }[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");

  React.useEffect(() => {
    const namespaceParams = namespace.params || [];
    const initialUpdateDtos = namespaceParams.map((param) => ({
      id: param.id,
      value: param.value || "",
    }));

    originalValuesRef.current = initialUpdateDtos;
    useConfigStore.getState().set("updateDtos", initialUpdateDtos);
    setSearchQuery("");
  }, [namespace]);

  React.useEffect(() => {
    return () => {
      useConfigStore.getState().reset();
    };
  }, []);

  const { mutateAsync: updateConfigs, isPending: isSaving } = useMutation({
    mutationFn: async (data: { id: number; value: string }[]) => {
      return api.admin.configuration.update(data);
    },
    onSuccess: () => {
      onUpdated();
    },
  });

  const handleSave = React.useCallback(() => {
    const latestUpdateDtos = useConfigStore.getState().updateDtos;
    toast.promise(updateConfigs(latestUpdateDtos), {
      loading: t("configuration.actions.saving", "Saving..."),
      success: t(
        "configuration.messages.updateSuccess",
        "Configuration updated successfully",
      ),
      error: (error) =>
        error.response?.data?.message ||
        error.message ||
        t(
          "configuration.messages.updateError",
          "Failed to update configuration",
        ),
    });
  }, [t, updateConfigs]);

  const handleReset = React.useCallback(() => {
    useConfigStore.getState().set("updateDtos", [...originalValuesRef.current]);
    toast.info(
      t(
        "configuration.messages.resetSuccess",
        "Configuration reset to original values",
      ),
    );
  }, [t]);

  React.useEffect(() => {
    setContent?.(
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {footerExtraActions}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleReset}
          disabled={isSaving}
        >
          <RotateCcw className="h-4 w-4 mr-1" />
          {t("configuration.actions.resetAll", "Reset All")}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={handleSave}
          disabled={isSaving}
        >
          <Save className="h-4 w-4 mr-1" />
          {t("configuration.actions.saveChanges", "Save Changes")}
        </Button>
      </div>,
    );

    return () => {
      clearContent?.();
    };
  }, [
    clearContent,
    footerExtraActions,
    handleReset,
    handleSave,
    isSaving,
    setContent,
    t,
  ]);

  const selectedParams = React.useMemo(() => {
    const params = namespace.params ?? [];
    if (!searchQuery.trim()) return params;

    const query = searchQuery.toLowerCase();
    return params.filter(
      (param) =>
        param.name?.toLowerCase().includes(query) ||
        param.description?.toLowerCase().includes(query),
    );
  }, [namespace, searchQuery]);

  const groupedParams = React.useMemo(
    () => _.groupBy(selectedParams, (param) => param.name?.split(".")[0]),
    [selectedParams],
  );

  return (
    <div className={cn("flex flex-col gap-6 w-full pb-12", className)}>
      <main className="flex-1 w-full space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search params in this namespace..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {selectedParams.length ? (
          <div className="flex flex-col gap-8">
            {Object.entries(groupedParams).map(([groupKey, params]) => (
              <section key={groupKey} className="space-y-4">
                <div className="flex items-center gap-2 border-b pb-2">
                  <h3 className="text-sm font-semibold capitalize tracking-tight">
                    {_.startCase(groupKey)}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    ({params.length})
                  </span>
                </div>

                <div className="space-y-4">
                  {[...params]
                    .sort((a, b) => a.variant.localeCompare(b.variant))
                    .map((param) => {
                      const isBoolean = param.variant === ParamVariant.BOOLEAN;

                      return (
                        <div
                          key={param.id}
                          className={cn(
                            "flex gap-3",
                            isBoolean
                              ? "flex-row items-center justify-between"
                              : "flex-col lg:flex-row lg:items-center lg:justify-between",
                          )}
                        >
                          <div className={isBoolean ? "flex-1" : "lg:w-1/4"}>
                            <Label className="text-sm font-bold">
                              {_.startCase(
                                param.name?.includes(".")
                                  ? param.name.split(".").slice(1).join(" ")
                                  : param.name,
                              )}
                            </Label>
                            {param.description && (
                              <p className="text-xs text-muted-foreground">
                                {param.description}
                              </p>
                            )}
                          </div>
                          <div className={isBoolean ? "shrink-0" : "lg:w-3/4"}>
                            <ConfigurationInput configurationParam={param} />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground w-full text-center py-6">
            {searchQuery
              ? "No configuration params match your search"
              : "No configuration params in this namespace"}
          </p>
        )}
      </main>
    </div>
  );
}
