import React from "react";
import { Plus, Edit, Trash2, GraduationCap } from "lucide-react";
import { Button } from "@softsurgery/ui";
import { SeeMoreText } from "@softsurgery/components";
import { ResponseEducationDto } from "api-client";
import { useTranslation } from "react-i18next";

interface EducationSectionProps {
  educations: ResponseEducationDto[];
  onOpenAddSheet: () => void;
  onOpenEditSheet: (education: ResponseEducationDto) => void;
  onOpenDeleteDialog: (id: number) => void;
}

export function EducationSection({
  educations,
  onOpenAddSheet,
  onOpenEditSheet,
  onOpenDeleteDialog,
}: EducationSectionProps) {
  const { t } = useTranslation("user-management");

  return (
    <section className="flex flex-col gap-5 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold text-foreground">
            {t("userManagement.inspect.career.education.page.title")}
          </h2>
        </div>
        <Button
          type="button"
          onClick={onOpenAddSheet}
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full border border-border hover:bg-primary/15 active:bg-primary/15"
          aria-label={t(
            "userManagement.inspect.career.education.sheet.createTitle",
          )}
          title={t("userManagement.inspect.career.education.sheet.createTitle")}
        >
          <Plus className="h-[18px] w-[18px] text-primary" />
        </Button>
      </div>

      {/* Education Section */}
      {educations && educations.length > 0 ? (
        <div className="flex flex-col gap-6 overflow-y-auto no-scrollbar">
          {educations.map((education) => (
            <div
              key={education.id}
              className="group relative flex items-start gap-3 rounded-xl"
            >
              {/* School tile */}
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/50 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>

              {/* Main Content */}
              <div className="flex-1 min-w-0 pr-16">
                <h3 className="text-[15px] font-bold text-foreground">
                  {education.title ||
                    t("userManagement.inspect.career.education.page.untitled")}
                </h3>

                {education.institution && (
                  <p className="mt-0.5 text-sm font-semibold text-muted-foreground">
                    {education.institution}
                  </p>
                )}

                {education.description && (
                  <SeeMoreText
                    className="mt-2.5"
                    showMoreLabel={t("userManagement.inspect.career.showMore")}
                    showLessLabel={t("userManagement.inspect.career.showLess")}
                  >
                    {education.description}
                  </SeeMoreText>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 absolute top-0 right-0">
                <Button
                  onClick={() => onOpenEditSheet(education)}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  aria-label={t(
                    "userManagement.inspect.career.education.sheet.updateTitle",
                  )}
                  title={t(
                    "userManagement.inspect.career.education.sheet.updateTitle",
                  )}
                >
                  <Edit className="h-4 w-4" />
                </Button>

                <Button
                  onClick={() => {
                    if (education.id) onOpenDeleteDialog(education.id);
                  }}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                  aria-label={t(
                    "userManagement.inspect.career.education.dialogs.deleteTitle",
                  )}
                  title={t(
                    "userManagement.inspect.career.education.dialogs.deleteTitle",
                  )}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-10 text-center">
          <p className="text-sm italic text-muted-foreground">
            {t("userManagement.inspect.career.education.page.empty")}
          </p>
          <Button onClick={onOpenAddSheet} variant="link" className="mt-2">
            {t("userManagement.inspect.career.education.page.addFirst")}
          </Button>
        </div>
      )}
    </section>
  );
}
