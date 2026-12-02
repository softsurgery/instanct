import React from "react";
import { useTranslation } from "react-i18next";
import {
  Field,
  FieldVariant,
  FormBuilder,
  FormStructure,
  SwitchFieldProps,
} from "@softsurgery/form-builder";

interface GlobalConfigurationFormProps {
  positionsVisibleToEveryone: boolean;
  includeConnectedUsers: boolean;
  disabled: boolean;
  onPositionsVisibleChange: (checked: boolean) => void;
  onIncludeConnectedUsersChange: (checked: boolean) => void;
}

export const GlobalConfigurationForm: React.FC<
  GlobalConfigurationFormProps
> = ({
  positionsVisibleToEveryone,
  includeConnectedUsers,
  disabled,
  onPositionsVisibleChange,
  onIncludeConnectedUsersChange,
}) => {
  const { t } = useTranslation("service-management");

  const structure = React.useMemo<FormStructure>(() => {
    const positionsVisibleField: Field<SwitchFieldProps> = {
      id: "positionsVisibleToEveryone",
      label: t(
        "map.configuration.positionsVisibleLabel",
        "Show positions to everyone",
      ),
      variant: FieldVariant.SWITCH,
      description: t(
        "map.configuration.positionsVisibleDescription",
        "Appear in app even without an accepted request.",
      ),
      props: {
        checked: positionsVisibleToEveryone,
        disabled,
        onCheckedChange: onPositionsVisibleChange,
      },
    };

    const includeConnectedUsersField: Field<SwitchFieldProps> = {
      id: "includeConnectedUsers",
      label: t(
        "map.configuration.includeConnectedUsersLabel",
        "Show active session users",
      ),
      variant: FieldVariant.SWITCH,
      description: t(
        "map.configuration.includeConnectedUsersDescription",
        "Show users actually having an active session on the map and broadcast everyone on the socket.",
      ),
      props: {
        checked: includeConnectedUsers,
        disabled,
        onCheckedChange: onIncludeConnectedUsersChange,
      },
    };

    return {
      title: "",
      description: "",
      includeHeader: false,
      fieldsets: [
        {
          title: t("map.configuration.visibilityTitle", "Visibility"),
          description: t(
            "map.configuration.visibilityDescription",
            "Control experimental geolocation visibility rules.",
          ),
          rows: [
            {
              fields: [positionsVisibleField],
            },
            {
              fields: [includeConnectedUsersField],
            },
          ],
        },
      ],
    };
  }, [
    positionsVisibleToEveryone,
    includeConnectedUsers,
    disabled,
    onPositionsVisibleChange,
    onIncludeConnectedUsersChange,
    t,
  ]);

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-4">
      <FormBuilder structure={structure} className="w-full" />
    </div>
  );
};
