import { Input, Switch } from "@softsurgery/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@softsurgery/ui";
import { useConfigStore } from "@/hooks/stores/userConfigStore";
import { cn } from "@softsurgery/lib";
import { ResponseConfigurationParamDto } from "api-client";
import { ParamVariant } from "@softsurgery/x-materials";
import { useTranslation } from "react-i18next";
import { ConfigurationListInput } from "./ConfigurationListInput";
import { ConfigurationSliderInput } from "./ConfigurationSliderInput";

interface ConfigurationInputProps {
  className?: string;
  configurationParam: ResponseConfigurationParamDto;
}

export const ConfigurationInput = ({
  className,
  configurationParam,
}: ConfigurationInputProps) => {
  const { t } = useTranslation("content-management");
  const configStore = useConfigStore();

  const currentValue =
    configStore.updateDtos.find((p) => p.id === configurationParam.id)?.value ||
    "";

  const handleChange = (newValue: string) => {
    const newUpdateDtos = configStore.updateDtos.filter(
      (p) => p.id !== configurationParam.id,
    );
    newUpdateDtos.push({ id: configurationParam.id, value: newValue });
    configStore.set("updateDtos", newUpdateDtos);
  };

  switch (configurationParam.variant) {
    case ParamVariant.STRING:
      return (
        <Input
          className={cn("w-full", className)}
          value={currentValue}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={t("configuration.inputs.enter", {
            name: configurationParam.name,
          })}
        />
      );

    case ParamVariant.NUMBER:
      return (
        <ConfigurationSliderInput
          className={className}
          configurationParam={configurationParam}
          value={currentValue}
          onChange={handleChange}
        />
      );

    case ParamVariant.BOOLEAN:
      return (
        <Switch
          checked={currentValue === "true"}
          onCheckedChange={(checked) => handleChange(String(checked))}
        />
      );

    case ParamVariant.SELECT:
      return (
        <Select value={currentValue} onValueChange={handleChange}>
          <SelectTrigger className={cn("w-full", className)}>
            <SelectValue placeholder={t("configuration.inputs.select")} />
          </SelectTrigger>
          <SelectContent>
            {configurationParam.options?.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );

    case ParamVariant.LIST:
      return (
        <ConfigurationListInput
          className={className}
          configurationParam={configurationParam}
          value={currentValue}
          onChange={handleChange}
        />
      );

    default:
      return null;
  }
};
