import { describe, expect, it } from "vitest";
import { ResumeFileTooLargeError } from "../../src/modules/resumes/domain/resume-file-errors";
import { validateResumeFile } from "../../src/modules/resumes/domain/validate-resume-file";

describe("validateResumeFile", () => {
  it("accepts a PDF with a valid signature", () => {
    const result = validateResumeFile({
      data: Buffer.from("%PDF-1.7 test"),
      mediaType: "application/pdf",
      originalFileName: "resume.pdf",
    });

    expect(result.format).toBe("pdf");
    expect(result.sizeBytes).toBe(13);
  });

  it("rejects a file larger than the configured limit", () => {
    expect(() =>
      validateResumeFile(
        {
          data: Buffer.from("%PDF-1.7 test"),
          mediaType: "application/pdf",
          originalFileName: "resume.pdf",
        },
        4,
      ),
    ).toThrow(ResumeFileTooLargeError);
  });
});
