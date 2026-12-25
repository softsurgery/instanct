import React from "react";
import _ from "lodash";
import { useTranslation } from "react-i18next";
import { useConfigurations } from "@softsurgery/hooks";
import { NavTab, Spinner } from "@softsurgery/components";
import { cn } from "@softsurgery/lib";
import { ConfigurationNamespaceEditor } from "@/components/content-management/configuration/ConfigurationNamespaceEditor";

interface ConfigurationsProps {
  className?: string;
  userId?: string;
}

export const Configurations = ({ className, userId }: ConfigurationsProps) => {
  const { t } = useTranslation("user-management");
  const { configurations, isConfigurationsPending, refetchConfigurations } =
    useConfigurations({
      userId,
      enabled: Boolean(userId),
    });

  const sortedNamespaces = React.useMemo(() => {
    if (!configurations) return [];
    return [...configurations].sort((a, b) =>
      (a.name || "").localeCompare(b.name || ""),
    );
  }, [configurations]);

  const [selectedNamespaceId, setSelectedNamespaceId] = React.useState<
    string | null
  >(null);

  const activeNamespace = React.useMemo(() => {
    if (!sortedNamespaces.length) return null;
    if (selectedNamespaceId) {
      const matched = sortedNamespaces.find(
        (n) => n.id === selectedNamespaceId,
      );
      if (matched) return matched;
    }
    return sortedNamespaces[0];
  }, [selectedNamespaceId, sortedNamespaces]);

  if (isConfigurationsPending) {
    return (
      <div className={cn("flex items-center justify-center py-12", className)}>
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (!sortedNamespaces.length || !activeNamespace) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center py-12",
          className,
        )}
      >
        <p className="text-sm text-muted-foreground">
          {t(
            "userManagement.inspect.configurations.empty",
            "No configuration namespaces found for this user.",
          )}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6 w-full", className)}>
      <NavTab
        activeHref={activeNamespace.id}
        onSelect={(item) => setSelectedNamespaceId(item.href)}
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
