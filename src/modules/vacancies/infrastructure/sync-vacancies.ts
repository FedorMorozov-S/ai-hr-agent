import { createHash } from "node:crypto";
import {
  Prisma,
  type PrismaClient,
  type VacancyCriterionType,
  type VacancyQuestionType,
} from "@prisma/client";
import type { VacanciesConfig } from "./vacancies-config";

const CRITERION_TYPES: Record<string, VacancyCriterionType> = {
  skill: "SKILL",
  years_of_experience: "YEARS_OF_EXPERIENCE",
  education: "EDUCATION",
  language: "LANGUAGE",
  custom: "CUSTOM",
};

const QUESTION_TYPES: Record<string, VacancyQuestionType> = {
  text: "TEXT",
  number: "NUMBER",
  boolean: "BOOLEAN",
  single_choice: "SINGLE_CHOICE",
  multiple_choice: "MULTIPLE_CHOICE",
};

export async function syncVacancies(
  prisma: PrismaClient,
  organizationSlug: string,
  config: VacanciesConfig,
): Promise<void> {
  if (config.organizationId !== organizationSlug) {
    throw new Error("organizationId в YAML не совпадает с ORGANIZATION_SLUG");
  }

  const organization = await prisma.organization.findUniqueOrThrow({ where: { slug: organizationSlug } });

  await prisma.$transaction(async (tx) => {
    const configuredVacancyIds = config.vacancies.map((vacancy) => vacancy.id);

    for (const vacancyConfig of config.vacancies) {
      const sourceHash = createHash("sha256").update(JSON.stringify(vacancyConfig)).digest("hex");
      const vacancy = await tx.vacancy.upsert({
        where: {
          organizationId_externalId: {
            organizationId: organization.id,
            externalId: vacancyConfig.id,
          },
        },
        create: {
          organizationId: organization.id,
          externalId: vacancyConfig.id,
          title: vacancyConfig.title,
          description: vacancyConfig.description,
          isActive: vacancyConfig.active,
          configVersion: config.version,
          sourceHash,
        },
        update: {
          title: vacancyConfig.title,
          description: vacancyConfig.description,
          isActive: vacancyConfig.active,
          configVersion: config.version,
          sourceHash,
        },
      });

      for (const criterion of vacancyConfig.criteria) {
        await tx.vacancyCriterion.upsert({
          where: { vacancyId_externalId: { vacancyId: vacancy.id, externalId: criterion.id } },
          create: {
            vacancyId: vacancy.id,
            externalId: criterion.id,
            type: requiredValue(CRITERION_TYPES, criterion.type),
            title: criterion.title,
            description: criterion.description,
            isRequired: criterion.required,
            weight: criterion.weight,
            parameters: criterion.parameters as Prisma.InputJsonValue,
            ruleVersion: config.version,
          },
          update: {
            type: requiredValue(CRITERION_TYPES, criterion.type),
            title: criterion.title,
            description: criterion.description,
            isRequired: criterion.required,
            weight: criterion.weight,
            parameters: criterion.parameters as Prisma.InputJsonValue,
            ruleVersion: config.version,
            isActive: true,
          },
        });
      }

      await tx.vacancyCriterion.updateMany({
        where: {
          vacancyId: vacancy.id,
          externalId: { notIn: vacancyConfig.criteria.map((criterion) => criterion.id) },
        },
        data: { isActive: false },
      });

      for (const question of vacancyConfig.questions) {
        await tx.vacancyQuestion.upsert({
          where: { vacancyId_externalId: { vacancyId: vacancy.id, externalId: question.id } },
          create: {
            vacancyId: vacancy.id,
            externalId: question.id,
            type: requiredValue(QUESTION_TYPES, question.type),
            text: question.text,
            isRequired: question.required,
            sortOrder: question.order,
            options: question.options ?? Prisma.JsonNull,
            version: config.version,
          },
          update: {
            type: requiredValue(QUESTION_TYPES, question.type),
            text: question.text,
            isRequired: question.required,
            sortOrder: question.order,
            options: question.options ?? Prisma.JsonNull,
            version: config.version,
            isActive: true,
          },
        });
      }

      await tx.vacancyQuestion.updateMany({
        where: {
          vacancyId: vacancy.id,
          externalId: { notIn: vacancyConfig.questions.map((question) => question.id) },
        },
        data: { isActive: false },
      });
    }

    // Исторические ссылки сохраняются: отсутствующие вакансии только деактивируются.
    await tx.vacancy.updateMany({
      where: {
        organizationId: organization.id,
        externalId: { notIn: configuredVacancyIds },
      },
      data: { isActive: false },
    });
  });
}

function requiredValue<T>(values: Record<string, T>, key: string): T {
  const value = values[key];
  if (value === undefined) {
    throw new Error(`Неизвестное значение конфигурации: ${key}`);
  }
  return value;
}
