import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { RotateCcw, Save, Smartphone } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@softsurgery/ui";
import { useBreadcrumb, useIntro, useUI } from "@softsurgery/contexts";
import { Spinner } from "@softsurgery/components";
import { useConfigurationByName } from "api-client/hooks/content/configurations/useConfigurationByName";
import type { UpdateConfigurationParameterDto } from "api-client";
import { api } from "@/lib/api";

type PlatformKey = "ios" | "android";

interface PlatformVersionState {
  minVersion: string;
  storeUrl: string;
}

type VersionFormState = Record<PlatformKey, PlatformVersionState>;

const PLATFORM_CONFIG: {
  key: PlatformKey;
  minVersionParam: string;
  storeUrlParam: string;
  storePlaceholder: string;
}[] = [
  {
    key: "ios",
    minVersionParam: "version.ios.minVersion",
    storeUrlParam: "version.ios.storeUrl",
    storePlaceholder: "https://apps.apple.com/app/id...",
  },
  {
    key: "android",
    minVersionParam: "version.android.minVersion",
    storeUrlParam: "version.android.storeUrl",
    storePlaceholder:
      "https://play.google.com/store/apps/details?id=com.instanct.instanctma",
  },
];

const SEMVER_REGEX = /^\d+\.\d+\.\d+(-[0-9A-Za-z-.]+)?(\+[0-9A-Za-z-.]+)?$/;
const ALLOWED_URL_SCHEME_REGEX = /^(https:\/\/|itms-apps:\/\/|market:\/\/)/i;

function isValidSemverOrEmpty(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === "" || SEMVER_REGEX.test(trimmed);
}

function isValidStoreUrlOrEmpty(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === "" || ALLOWED_URL_SCHEME_REGEX.test(trimmed);
}

export const VersionManagerPortal = () => {
  const { t } = useTranslation("service-management");
  const queryClient = useQueryClient();
  const { setRoutes, clearRoutes } = useBreadcrumb();
  const { setIntro, clearIntro } = useIntro();
  const {
    setEnableMainOverflow,
    clearEnableMainOverflow,
    setEnableContainer,
    clearEnableContainer,
  } = useUI();

  React.useEffect(() => {
    setRoutes?.([
      {
        title: t("breadcrumbs.serviceManagement", "Service Management"),
        href: "#",
      },
      {
        title: t("breadcrumbs.versionControl", "Version Control"),
        href: "/version-manager",
      },
    ]);
    setIntro?.(
      t("versionControl.page.title", "Version Control"),
      t(
        "versionControl.page.description",
        "Manage minimum supported mobile app versions and store update links.",
      ),
    );
    setEnableMainOverflow?.(true);
    setEnableContainer?.(true);
    return () => {
      clearRoutes?.();
      clearIntro?.();
      clearEnableMainOverflow?.();
      clearEnableContainer?.();
    };
  }, [
    clearEnableContainer,
    clearEnableMainOverflow,
    clearIntro,
    clearRoutes,
    setEnableContainer,
    setEnableMainOverflow,
    setIntro,
    setRoutes,
    t,
  ]);

  const { configuration, isConfigurationPending, refetchConfiguration } =
    useConfigurationByName({ name: "application" });

  const paramMap = React.useMemo(() => {
    const map = new Map<string, { id: number; value: string }>();
    for (const param of configuration?.params ?? []) {
      if (param.name) {
        map.set(param.name, { id: param.id, value: param.value ?? "" });
      }
    }
    return map;
  }, [configuration]);

  const initialFormState = React.useMemo<VersionFormState>(
    () => ({
      ios: {
        minVersion: paramMap.get("version.ios.minVersion")?.value ?? "",
        storeUrl: paramMap.get("version.ios.storeUrl")?.value ?? "",
      },
      android: {
        minVersion: paramMap.get("version.android.minVersion")?.value ?? "",
        storeUrl: paramMap.get("version.android.storeUrl")?.value ?? "",
      },
    }),
    [paramMap],
  );

  const [formState, setFormState] =
    React.useState<VersionFormState>(initialFormState);

  React.useEffect(() => {
    setFormState(initialFormState);
  }, [initialFormState]);

  const validationErrors = React.useMemo(() => {
    const errors: Partial<Record<string, string>> = {};
    for (const platform of PLATFORM_CONFIG) {
      const values = formState[platform.key];
      if (!isValidSemverOrEmpty(values.minVersion)) {
        errors[`${platform.key}.minVersion`] = t(
          "versionControl.validation.invalidSemver",
          "Must be a valid semver version (e.g. 1.0.0) or empty.",
        );
      }
      if (!isValidStoreUrlOrEmpty(values.storeUrl)) {
        errors[`${platform.key}.storeUrl`] = t(
          "versionControl.validation.invalidStoreUrl",
          "Must start with https://, itms-apps://, or market://.",
        );
      }
    }
    return errors;
  }, [formState, t]);

  const hasValidationErrors = Object.keys(validationErrors).length > 0;

  const isDirty = React.useMemo(
    () =>
      PLATFORM_CONFIG.some(({ key }) => {
        const current = formState[key];
        const initial = initialFormState[key];
        return (
          current.minVersion.trim() !== initial.minVersion.trim() ||
          current.storeUrl.trim() !== initial.storeUrl.trim()
        );
      }),
    [formState, initialFormState],
  );

  const { mutateAsync: updateConfigs, isPending: isSaving } = useMutation({
    mutationFn: (payload: UpdateConfigurationParameterDto[]) =>
      api.admin.configuration.update(payload),
    onSuccess: () => {
      refetchConfiguration();
      queryClient.invalidateQueries({ queryKey: ["app-version-policy"] });
    },
  });

  const handleFieldChange = (
    platform: PlatformKey,
    field: keyof PlatformVersionState,
    value: string,
  ) => {
    setFormState((prev) => ({
      ...prev,
      [platform]: {
        ...prev[platform],
        [field]: value,
      },
    }));
  };

  const handleReset = () => {
    setFormState(initialFormState);
    toast.info(
      t(
        "versionControl.messages.resetInfo",
        "Version settings reset to saved values",
      ),
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasValidationErrors) {
      toast.error(
        t(
          "versionControl.validation.fixErrors",
          "Please fix validation errors before saving",
        ),
      );
      return;
    }

    const payload: UpdateConfigurationParameterDto[] = [];
    for (const platform of PLATFORM_CONFIG) {
      const minParam = paramMap.get(platform.minVersionParam);
      if (minParam) {
        payload.push({
          id: minParam.id,
          value: formState[platform.key].minVersion.trim(),
        });
      }
      const urlParam = paramMap.get(platform.storeUrlParam);
      if (urlParam) {
        payload.push({
          id: urlParam.id,
          value: formState[platform.key].storeUrl.trim(),
        });
      }
    }

    if (payload.length === 0) {
      toast.error(
        t(
          "versionControl.messages.missingParamsError",
          "Version configuration parameters were not found in the application namespace",
        ),
      );
      return;
    }

    toast.promise(updateConfigs(payload), {
      loading: t(
        "versionControl.messages.saving",
        "Saving version settings...",
      ),
      success: t(
        "versionControl.messages.updateSuccess",
        "Version settings updated successfully",
      ),
      error: (error) =>
        error?.response?.data?.message ||
        error?.message ||
        t(
          "versionControl.messages.updateError",
          "Failed to update version settings",
        ),
    });
  };

  if (isConfigurationPending) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 py-4">
      <div className="grid gap-6 md:grid-cols-2">
        {PLATFORM_CONFIG.map((platform) => {
          const values = formState[platform.key];
          const minVersionError =
            validationErrors[`${platform.key}.minVersion`];
          const storeUrlError = validationErrors[`${platform.key}.storeUrl`];
          const hasMissingParams =
            !paramMap.has(platform.minVersionParam) ||
            !paramMap.has(platform.storeUrlParam);
          const platformTitle = t(
            `versionControl.platforms.${platform.key}.title`,
            platform.key === "ios" ? "iOS" : "Android",
          );
          const platformDescription = t(
            `versionControl.platforms.${platform.key}.description`,
            platform.key === "ios"
              ? "Apple App Store minimum version and update link."
              : "Google Play Store minimum version and update link.",
          );

          return (
            <Card key={platform.key}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-5 w-5 text-muted-foreground" />
                    <CardTitle>{platformTitle}</CardTitle>
                  </div>
                  <Badge
                    variant={values.minVersion.trim() ? "default" : "secondary"}
                  >
                    {values.minVersion.trim()
                      ? t("versionControl.badges.minVersion", {
                          version: values.minVersion.trim(),
                          defaultValue: `Min v${values.minVersion.trim()}`,
                        })
                      : t("versionControl.badges.noMinimum", "No minimum")}
                  </Badge>
                </div>
                <CardDescription>{platformDescription}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor={`${platform.key}-min-version`}>
                    {t(
                      "versionControl.fields.minVersionLabel",
                      "Minimum Supported Version",
                    )}
                  </Label>
                  <Input
                    id={`${platform.key}-min-version`}
                    placeholder={t(
                      "versionControl.fields.minVersionPlaceholder",
                      "1.0.0",
                    )}
                    value={values.minVersion}
                    disabled={isSaving || hasMissingParams}
                    onChange={(e) =>
                      handleFieldChange(
                        platform.key,
                        "minVersion",
                        e.target.value,
                      )
                    }
                  />
                  {minVersionError ? (
                    <p className="text-xs text-destructive">{minVersionError}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {t(
                        "versionControl.fields.minVersionHint",
                        "Semver format (X.Y.Z). Leave blank to disable forced updates.",
                      )}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`${platform.key}-store-url`}>
                    {t("versionControl.fields.storeUrlLabel", "Store URL")}
                  </Label>
                  <Input
                    id={`${platform.key}-store-url`}
                    placeholder={platform.storePlaceholder}
                    value={values.storeUrl}
                    disabled={isSaving || hasMissingParams}
                    onChange={(e) =>
                      handleFieldChange(
                        platform.key,
                        "storeUrl",
                        e.target.value,
                      )
                    }
                  />
                  {storeUrlError ? (
                    <p className="text-xs text-destructive">{storeUrlError}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {t(
                        "versionControl.fields.storeUrlHint",
                        "Allowed schemes: https://, itms-apps://, market://",
                      )}
                    </p>
                  )}
                </div>

                {hasMissingParams ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    {t("versionControl.warnings.missingParams", {
                      platform: platformTitle,
                      defaultValue: `Configuration parameters for ${platformTitle} are missing in the application namespace.`,
                    })}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
          disabled={!isDirty || isSaving}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" />
          {t("versionControl.actions.reset", "Reset")}
        </Button>
        <Button
          type="submit"
          disabled={!isDirty || hasValidationErrors || isSaving}
        >
          <Save className="mr-1.5 h-4 w-4" />
          {isSaving
            ? t("versionControl.actions.saving", "Saving...")
            : t("versionControl.actions.saveChanges", "Save Changes")}
        </Button>
      </div>
    </form>
  );
};
