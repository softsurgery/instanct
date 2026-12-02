import React from "react";
import { useRouter } from "next/router";
import { Button, cn } from "@softsurgery/ui";
import { useBreadcrumb, useIntro, useUI } from "@softsurgery/contexts";
import { useConfigurations } from "api-client/hooks/content/configurations/useConfigurations";
import _ from "lodash";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfigurationNamespaceEditor } from "./ConfigurationNamespaceEditor";

interface ConfigurationEditPortalProps {
  id: string;
  className?: string;
}

export function ConfigurationEditPortal({
  id,
  className,
}: ConfigurationEditPortalProps) {
  const router = useRouter();
  const { t } = useTranslation("content-management");
  const { setRoutes, clearRoutes } = useBreadcrumb();
  const { setIntro, clearIntro } = useIntro();
  const {
    setEnableMainOverflow,
    clearEnableMainOverflow,
    setEnableContainer,
    clearEnableContainer,
  } = useUI();
  const { configurations, isConfigurationsPending, refetchConfigurations } =
    useConfigurations({ global: true });

  const namespace = React.useMemo(() => {
    if (!configurations) return null;
    return configurations.find((n) => n.id === id || n.name === id) ?? null;
  }, [configurations, id]);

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
    const titleName = namespace?.name
      ? _.startCase(namespace.name)
      : "Configuration";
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
      {
        title: titleName,
        href: `/content-management/configuration/${id}`,
      },
    ]);

    setIntro?.(
      titleName,
      namespace?.description || "Configure and manage runtime parameters.",
    );

    return () => {
      clearRoutes?.();
      clearIntro?.();
    };
  }, [clearIntro, clearRoutes, id, namespace, setIntro, setRoutes, t]);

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

  if (!namespace) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <p className="text-sm text-muted-foreground">
          Configuration namespace not found.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push("/content-management/configuration")}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Configurations
        </Button>
      </div>
    );
  }

  const backButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => router.push("/content-management/configuration")}
    >
      <ArrowLeft className="h-4 w-4 mr-1" />
      Back to Configurations
    </Button>
  );

  return (
    <ConfigurationNamespaceEditor
      namespace={namespace}
      onUpdated={refetchConfigurations}
      footerExtraActions={backButton}
      className={cn("mt-4 max-w-5xl mx-auto", className)}
    />
  );
}
