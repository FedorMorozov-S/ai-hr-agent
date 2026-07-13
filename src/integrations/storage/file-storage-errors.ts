import { ApplicationError } from "../../shared/errors/application-error";

export class StoredFileNotFoundError extends ApplicationError {
  public constructor(key: string, options?: ErrorOptions) {
    super(`Файл ${key} не найден`, "STORED_FILE_NOT_FOUND", options);
  }
}

export class StoredFileReadError extends ApplicationError {
  public constructor(key: string, options?: ErrorOptions) {
    super(`Не удалось прочитать файл ${key}`, "STORED_FILE_READ_ERROR", options);
  }
}

export class StoredFileWriteError extends ApplicationError {
  public constructor(options?: ErrorOptions) {
    super("Не удалось сохранить файл", "STORED_FILE_WRITE_ERROR", options);
  }
}
