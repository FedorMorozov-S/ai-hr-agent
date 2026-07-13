import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import { z } from "zod";

const criterionSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  type: z.enum(["skill", "years_of_experience", "education", "language", "custom"]),
  title: z.string().min(1),
  description: z.string().min(1),
  required: z.boolean().default(false),
  weight: z.number().positive(),
  parameters: z.record(z.string(), z.unknown()),
});

const questionSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  type: z.enum(["text", "number", "boolean", "single_choice", "multiple_choice"]),
  text: z.string().min(1),
  required: z.boolean().default(false),
  order: z.number().int().nonnegative(),
  options: z.array(z.string().min(1)).optional(),
});

export const vacanciesConfigSchema = z.object({
  version: z.string().min(1),
  organizationId: z.string().min(1),
  vacancies: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        title: z.string().min(1),
        description: z.string().min(1),
        active: z.boolean().default(true),
        criteria: z.array(criterionSchema),
        questions: z.array(questionSchema),
      }),
    )
    .min(1),
});

export type VacanciesConfig = z.infer<typeof vacanciesConfigSchema>;

export async function loadVacanciesConfig(path: string): Promise<VacanciesConfig> {
  const yaml = await readFile(path, "utf8");
  return vacanciesConfigSchema.parse(parse(yaml));
}
