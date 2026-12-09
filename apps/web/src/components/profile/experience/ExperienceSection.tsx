import React from "react";
import {
  Plus,
  Edit,
  Trash2,
  Briefcase,
  CalendarDays,
  Laptop,
  MapPin,
} from "lucide-react";
import { Button } from "@softsurgery/ui";
import { SeeMoreText } from "@softsurgery/components";
import { MetaChip } from "../cards/MetaChip";
import { ResponseExperienceDto } from "api-client";
import { useTranslation } from "react-i18next";

interface ExperienceSectionProps {
  experiences: ResponseExperienceDto[];
  onOpenAddSheet: () => void;
  onOpenEditSheet: (experience: ResponseExperienceDto) => void;
  onOpenDeleteDialog: (id: number) => void;
}

export function ExperienceSection({
  experiences,
  onOpenAddSheet,
  onOpenEditSheet,
  onOpenDeleteDialog,
}: ExperienceSectionProps) {
  const { t } = useTranslation("user-management");

  const formatDate = (date?: Date) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
  };

  const formatDateRange = (experience: ResponseExperienceDto) => {
    if (!experience.startDate) return null;
    const start = formatDate(experience.startDate);
    const end = experience.endDate
      ? formatDate(experience.endDate)
      : t("userManagement.inspect.career.experience.forms.present");
    return `${start} — ${end}`;
  };

  return (
    <section className="flex flex-col gap-5 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold text-foreground">
            {t("userManagement.inspect.career.experience.page.title")}
          </h2>
        </div>
        <Button
          type="button"
          onClick={onOpenAddSheet}
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full border border-border hover:bg-primary/15 active:bg-primary/15"
          aria-label={t(
            "userManagement.inspect.career.experience.sheet.createTitle",
          )}
          title={t(
            "userManagement.inspect.career.experience.sheet.createTitle",
          )}
        >
          <Plus className="h-[18px] w-[18px] text-primary" />
        </Button>
      </div>

      {/* Experience Section */}
      {experiences && experiences.length > 0 ? (
        <div className="flex flex-col gap-6 overflow-y-auto no-scrollbar">
          {experiences.map((experience) => {
            const range = formatDateRange(experience);
            const place = [
              experience.location,
              experience.locationType
                ? t(
                    `userManagement.inspect.career.experience.forms.locationTypes.${experience.locationType}`,
                  )
                : null,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <div
                key={experience.id}
                className="group relative flex items-start gap-3 rounded-xl"
              >
                {/* Role tile */}
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/50 text-white">
                  <Briefcase className="h-5 w-5" />
                </div>

                {/* Main Content */}
                <div className="flex-1 min-w-0 pr-16">
                  <h3 className="text-[15px] font-bold text-foreground">
                    {experience.title ||
                      t("userManagement.inspect.career.experience.page.untitled")}
                  </h3>

                  {experience.company && (
                    <p className="mt-0.5 text-sm font-semibold text-muted-foreground">
                      {experience.company}
                    </p>
                  )}

                  {(range || experience.workType || place) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {range && <MetaChip icon={CalendarDays} label={range} />}
                      {experience.workType && (
                        <MetaChip
                          icon={Laptop}
                          label={t(
                            `userManagement.inspect.career.experience.forms.workTypes.${experience.workType}`,
                          )}
                        />
                      )}
                      {place && <MetaChip icon={MapPin} label={place} />}
                    </div>
                  )}

                  {experience.description && (
                    <SeeMoreText
                      className="mt-2.5"
                      showMoreLabel={t("userManagement.inspect.career.showMore")}
                      showLessLabel={t("userManagement.inspect.career.showLess")}
                    >
                      {experience.description}
                    </SeeMoreText>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 absolute top-0 right-0">
                  <Button
                    onClick={() => onOpenEditSheet(experience)}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={t(
                      "userManagement.inspect.career.experience.sheet.updateTitle",
                    )}
                    title={t(
                      "userManagement.inspect.career.experience.sheet.updateTitle",
                    )}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>

                  <Button
                    onClick={() => {
                      if (experience.id) onOpenDeleteDialog(experience.id);
                    }}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                    aria-label={t(
                      "userManagement.inspect.career.experience.dialogs.deleteTitle",
                    )}
                    title={t(
                      "userManagement.inspect.career.experience.dialogs.deleteTitle",
                    )}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-10 text-center">
          <p className="text-sm italic text-muted-foreground">
            {t("userManagement.inspect.career.experience.page.empty")}
          </p>
          <Button onClick={onOpenAddSheet} variant="link" className="mt-2">
            {t("userManagement.inspect.career.experience.page.addFirst")}
          </Button>
        </div>
      )}
    </section>
  );
}
