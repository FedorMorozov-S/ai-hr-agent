import type { ResumeFileFormat } from "../../modules/resumes/domain/resume-file";
import type { ResumeExtraction } from "./resume-extraction.schema";

export interface ResumeExtractionInput {
  data: Buffer;
  fileName: string;
  format: ResumeFileFormat;
  mediaType: string;
}

export interface ResumeExtractionResult {
  data: ResumeExtraction;
  model: string;
  responseId: string;
  schemaVersion: string;
}

export interface ResumeExtractor {
  extract(input: ResumeExtractionInput, signal?: AbortSignal): Promise<ResumeExtractionResult>;
}
