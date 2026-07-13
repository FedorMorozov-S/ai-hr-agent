import { z } from "zod";

export const RESUME_EXTRACTION_SCHEMA_VERSION = "1.0.0";

const datedExperienceSchema = z.object({
  company: z.string(),
  position: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  description: z.string(),
  evidence: z.string(),
});

export const resumeExtractionSchema = z.object({
  fullName: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  summary: z.string().nullable(),
  skills: z.array(z.object({ name: z.string(), evidence: z.string() })),
  experience: z.array(datedExperienceSchema),
  education: z.array(
    z.object({
      institution: z.string(),
      degree: z.string().nullable(),
      field: z.string().nullable(),
      endDate: z.string().nullable(),
      evidence: z.string(),
    }),
  ),
  languages: z.array(
    z.object({
      language: z.string(),
      level: z.string().nullable(),
      evidence: z.string(),
    }),
  ),
  missingInformation: z.array(z.string()),
});

export type ResumeExtraction = z.infer<typeof resumeExtractionSchema>;

// Контракт предназначен для Responses API: text.format = { type, name, schema, strict }.
// Все свойства обязательны; неизвестное значение представляется null, а не отсутствующим ключом.
export const resumeExtractionJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "fullName",
    "email",
    "phone",
    "location",
    "summary",
    "skills",
    "experience",
    "education",
    "languages",
    "missingInformation",
  ],
  properties: {
    fullName: nullableString(),
    email: nullableString(),
    phone: nullableString(),
    location: nullableString(),
    summary: nullableString(),
    skills: {
      type: "array",
      items: strictObject(["name", "evidence"], {
        name: { type: "string" },
        evidence: { type: "string" },
      }),
    },
    experience: {
      type: "array",
      items: strictObject(["company", "position", "startDate", "endDate", "description", "evidence"], {
        company: { type: "string" },
        position: { type: "string" },
        startDate: nullableString(),
        endDate: nullableString(),
        description: { type: "string" },
        evidence: { type: "string" },
      }),
    },
    education: {
      type: "array",
      items: strictObject(["institution", "degree", "field", "endDate", "evidence"], {
        institution: { type: "string" },
        degree: nullableString(),
        field: nullableString(),
        endDate: nullableString(),
        evidence: { type: "string" },
      }),
    },
    languages: {
      type: "array",
      items: strictObject(["language", "level", "evidence"], {
        language: { type: "string" },
        level: nullableString(),
        evidence: { type: "string" },
      }),
    },
    missingInformation: { type: "array", items: { type: "string" } },
  },
} as const;

function nullableString() {
  return { type: ["string", "null"] } as const;
}

function strictObject(required: readonly string[], properties: Record<string, unknown>) {
  return { type: "object", additionalProperties: false, required, properties } as const;
}
