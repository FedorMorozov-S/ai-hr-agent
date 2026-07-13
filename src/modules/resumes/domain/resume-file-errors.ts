import { ApplicationError } from "../../../shared/errors/application-error";

export class ResumeFileTooLargeError extends ApplicationError {
  public constructor(maxBytes: number) {
    super(`Файл резюме превышает ограничение ${maxBytes} байт`, "RESUME_FILE_TOO_LARGE");
  }
}

export class UnsupportedResumeFileError extends ApplicationError {
  public constructor(message = "Поддерживаются только PDF, DOC и DOCX") {
    super(message, "UNSUPPORTED_RESUME_FILE");
  }
}

export class InvalidResumeFileSignatureError extends ApplicationError {
  public constructor() {
    super("Сигнатура файла не соответствует заявленному формату", "INVALID_RESUME_FILE_SIGNATURE");
  }
}
