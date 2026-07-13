import { describe, expect, it } from "vitest";
import { resumeExtractionSchema } from "../../src/integrations/openai/resume-extraction.schema";

describe("resumeExtractionSchema", () => {
  it("accepts a complete structured extraction", () => {
    const result = resumeExtractionSchema.parse({
      fullName: "Иван Иванов",
      email: null,
      phone: null,
      location: null,
      summary: null,
      skills: [],
      experience: [],
      education: [],
      languages: [],
      missingInformation: ["email"],
    });

    expect(result.fullName).toBe("Иван Иванов");
  });
});
