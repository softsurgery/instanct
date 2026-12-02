import React from "react";
import { useRouter } from "next/router";
import { useBreadcrumb, useIntro, useUI } from "@softsurgery/contexts";
import { useConfigurations } from "api-client/hooks/content/configurations/useConfigurations";
import { cn } from "@/lib/utils";
import { NavTab } from "@softsurgery/components";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import _ from "lodash";
import { ImportExportActions } from "../ImportExportActions";
import {
  buildConfigurationExport,
  downloadConfigurationExport,
  parseConfigurationImportFile,
  applyConfigurationImport,
} from "./configurationTransfer";
import { useConfigStore } from "@/hooks/stores/userConfigStore";
import { ConfigurationNamespaceEditor } from "./ConfigurationNamespaceEditor";

interface ConfigurationPortalProps {
  className?: string;
}

export const ConfigurationPortal = ({
  className,
}: ConfigurationPortalProps) => {
  const router = useRouter();
  const { t, ready } = useTranslation("content-management");
  const { setRoutes, clearRoutes } = useBreadcrumb();
  const { setIntro, clearIntro, setFloating, clearFloating } = useIntro();
  const {
    setEnableMainOverflow,
    clearEnableMainOverflow,
    setEnableContainer,
    clearEnableContainer,
  } = useUI();
  const { configurations, isConfigurationsPending, refetchConfigurations } =
    useConfigurations({ global: true });

  const sortedNamespaces = React.useMemo(() => {
    if (!configurations) return [];
    return [...configurations].sort((a, b) =>
      (a.name || "").localeCompare(b.name || ""),
    );
  }, [configurations]);

  const queryTab =
    typeof router.query.tab === "string" ? router.query.tab : undefined;

  const activeNamespace = React.useMemo(() => {
    if (!sortedNamespaces.length) return null;
    if (queryTab) {
      const matched = sortedNamespaces.find(
        (n) => n.id === queryTab || n.name === queryTab,
      );
      if (matched) return matched;
    }
    return sortedNamespaces[0];
  }, [queryTab, sortedNamespaces]);

  const handleTabChange = React.useCallback(
    (namespaceId: string) => {
      router.replace(
        {
          pathname: router.pathname,
          query: { ...router.query, tab: namespaceId },
        },
        undefined,
        { shallow: true },
      );
    },
    [router],
  );

  React.useEffect(() => {
    setEnableMainOverflow?.(true);
    setEnableContainer?.(true);
    return () => {
      clearEnableMainOverflow?.();
      clearEnableContainer?.();
    };
  }, [
    clearEnableContainer,
    clearEnableMainOverflow,
    setEnableContainer,
    setEnableMainOverflow,
  ]);

  React.useEffect(() => {
    setRoutes?.([
      {
        title: t(
          "configuration.breadcrumbs.contentManagement",
          "Content Management",
        ),
        href: "/content-management",
      },
      {
        title: t("configuration.breadcrumbs.configuration", "Configuration"),
        href: "/content-management/configuration",
      },
    ]);

    setIntro?.(
      t("configuration.page.title", "Configuration"),
      t(
        "configuration.page.description",
        "Manage and configure application properties in a structured format",
      ),
    );

    return () => {
      clearRoutes?.();
      clearIntro?.();
    };
  }, [clearIntro, clearRoutes, ready, setIntro, setRoutes, t]);

  const handleExportAll = React.useCallback(() => {
    if (!configurations || configurations.length === 0) return;
    const payload = buildConfigurationExport(
      configurations,
      useConfigStore.getState().updateDtos,
    );
    downloadConfigurationExport(payload);
    toast.success(
      t("configuration.messages.exportSuccess", "Configuration exported"),
    );
  }, [configurations, t]);

  const handleImport = React.useCallback(
    async (file: File) => {
      if (!configurations || configurations.length === 0) return;

      try {
        const raw = await file.text();
        const importedNamespaces = parseConfigurationImportFile(raw);
        const result = applyConfigurationImport(
          configurations,
          importedNamespaces,
          useConfigStore.getState().updateDtos,
        );
        useConfigStore.getState().set("updateDtos", result.updateDtos);
        toast.success(
          t("configuration.messages.importSuccess", {
            count: result.applied,
          }),
        );
        if (result.skipped > 0) {
          toast.info(
            t("configuration.messages.importSkipped", {
              count: result.skipped,
            }),
          );
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : t(
                "configuration.messages.importError",
                "Failed to import configuration",
              ),
        );
      }
    },
    [configurations, t],
  );

  React.useEffect(() => {
    setFloating?.(
      <ImportExportActions
        exportLabel={t("configuration.actions.export", "Export All")}
        importLabel={t("configuration.actions.import", "Import")}
        disabled={isConfigurationsPending || !configurations?.length}
        onExport={handleExportAll}
        onImport={handleImport}
      />,
    );

    return () => {
      clearFloating?.();
    };
  }, [
    clearFloating,
    configurations,
    handleExportAll,
    handleImport,
    isConfigurationsPending,
    setFloating,
    t,
  ]);

  if (isConfigurationsPending) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">
          {t(
            "configuration.loading.configurations",
            "Loading configuration...",
          )}
        </span>
      </div>
    );
  }

  if (!sortedNamespaces.length || !activeNamespace) {
    return (
      <div
        className={cn(
          "mt-4 flex flex-col items-center justify-center py-16",
          className,
        )}
      >
        <p className="text-sm text-muted-foreground">
          {t("configuration.empty", "No configuration namespaces found.")}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("mt-4 flex flex-col gap-6 w-full", className)}>
      <NavTab
        activeHref={activeNamespace.id}
        onSelect={(item) => handleTabChange(item.href)}
        items={sortedNamespaces.map((ns) => ({
          href: ns.id,
          title: _.startCase(ns.name || ns.id),
        }))}
      />

      <ConfigurationNamespaceEditor
        namespace={activeNamespace}
        onUpdated={refetchConfigurations}
      />
    </div>
  );
};
