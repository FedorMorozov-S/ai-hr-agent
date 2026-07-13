import { extname } from "node:path";
import {
  InvalidResumeFileSignatureError,
  ResumeFileTooLargeError,
  UnsupportedResumeFileError,
} from "./resume-file-errors";
import { MAX_RESUME_FILE_BYTES, type AcceptedResumeFile, type ResumeFileFormat } from "./resume-file";

const MEDIA_TYPES: Record<ResumeFileFormat, ReadonlySet<string>> = {
  pdf: new Set(["application/pdf"]),
  doc: new Set(["application/msword", "application/x-ole-storage"]),
  docx: new Set(["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip"]),
};

const OLE_SIGNATURE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

export interface ResumeUpload {
  data: Buffer;
  mediaType: string;
  originalFileName: string;
}

export function validateResumeFile(
  upload: ResumeUpload,
  maxBytes = MAX_RESUME_FILE_BYTES,
): AcceptedResumeFile {
  if (upload.data.byteLength > maxBytes) {
    throw new ResumeFileTooLargeError(maxBytes);
  }

  const format = extname(upload.originalFileName).toLowerCase().slice(1) as ResumeFileFormat;
  if (!(format in MEDIA_TYPES) || !MEDIA_TYPES[format].has(upload.mediaType.toLowerCase())) {
    throw new UnsupportedResumeFileError();
  }

  if (!hasExpectedSignature(upload.data, format)) {
    throw new InvalidResumeFileSignatureError();
  }

  return {
    ...upload,
    format,
    sizeBytes: upload.data.byteLength,
  };
}

function hasExpectedSignature(data: Buffer, format: ResumeFileFormat): boolean {
  if (format === "pdf") {
    return data.subarray(0, 5).equals(Buffer.from("%PDF-"));
  }

  if (format === "doc") {
    return data.subarray(0, OLE_SIGNATURE.length).equals(OLE_SIGNATURE);
  }

  return data[0] === 0x50 && data[1] === 0x4b && [0x03, 0x05, 0x07].includes(data[2] ?? -1);
}
