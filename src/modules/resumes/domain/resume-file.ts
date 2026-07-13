export const MAX_RESUME_FILE_BYTES = 10 * 1024 * 1024;

export const resumeFormats = ["pdf", "doc", "docx"] as const;
export type ResumeFileFormat = (typeof resumeFormats)[number];

export interface AcceptedResumeFile {
  data: Buffer;
  format: ResumeFileFormat;
  mediaType: string;
  originalFileName: string;
  sizeBytes: number;
}
