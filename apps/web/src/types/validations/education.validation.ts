import { z } from "zod";

const baseEducationSchema = z.object({
  title: z
    .string()
    .min(2, {
      message: "userManagement.inspect.career.education.validation.titleTooShort",
    })
    .max(100, {
      message: "userManagement.inspect.career.education.validation.titleTooLong",
    }),
  institution: z
    .string()
    .min(2, {
      message: "userManagement.inspect.career.education.validation.institutionTooShort",
    })
    .max(100, {
      message: "userManagement.inspect.career.education.validation.institutionTooLong",
    }),
  startDate: z
    .preprocess(
      (value) =>
        value === null || value === "" || value === undefined
          ? null
          : new Date(value as string),
      z.union([z.date(), z.null()]),
    )
    .refine(
      (date) => {
        if (!date) return true;
        return date <= new Date();
      },
      {
        message: "userManagement.inspect.career.education.validation.startDateFuture",
      },
    )
    .optional(),
  endDate: z
    .preprocess(
      (value) =>
        value === null || value === "" || value === undefined
          ? null
          : new Date(value as string),
      z.union([z.date(), z.null()]),
    )
    .optional(),
  description: z
    .string()
    .max(500, {
      message: "userManagement.inspect.career.education.validation.descriptionTooLong",
    })
    .optional(),
});

const createEducationSchema = baseEducationSchema
  .refine(
    (data) => {
      if (data.endDate && data.startDate) {
        return data.endDate > data.startDate;
      }
      return true;
    },
    {
      message: "userManagement.inspect.career.education.validation.endDateBeforeStart",
      path: ["endDate"],
    },
  )
  .refine(
    (data) => {
      if (data.endDate) {
        return data.endDate <= new Date();
      }
      return true;
    },
    {
      message: "userManagement.inspect.career.education.validation.endDateFuture",
      path: ["endDate"],
    },
  );

const updateEducationSchema = baseEducationSchema
  .refine(
    (data) => {
      if (data.endDate && data.startDate) {
        return data.endDate > data.startDate;
      }
      return true;
    },
    {
      message: "userManagement.inspect.career.education.validation.endDateBeforeStart",
      path: ["endDate"],
    },
  )
  .refine(
    (data) => {
      if (data.endDate) {
        return data.endDate <= new Date();
      }
      return true;
    },
    {
      message: "userManagement.inspect.career.education.validation.endDateFuture",
      path: ["endDate"],
    },
  );

export { baseEducationSchema, createEducationSchema, updateEducationSchema };
