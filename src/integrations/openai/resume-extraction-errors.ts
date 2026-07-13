import { ApplicationError } from "../../shared/errors/application-error";

export class AiRefusalError extends ApplicationError {
  public constructor(public readonly refusal: string) {
    super("Модель отказалась обрабатывать резюме", "AI_REFUSAL");
  }
}

export class AiIncompleteResponseError extends ApplicationError {
  public constructor(public readonly reason: string) {
    super("OpenAI вернул незавершённый ответ", "AI_INCOMPLETE_RESPONSE");
  }
}

export class AiTimeoutError extends ApplicationError {
  public constructor(options?: ErrorOptions) {
    super("Превышено время ожидания OpenAI", "AI_TIMEOUT", options);
  }
}

export class AiInvalidStructuredOutputError extends ApplicationError {
  public constructor(options?: ErrorOptions) {
    super("Ответ OpenAI не прошёл Zod-валидацию", "AI_INVALID_STRUCTURED_OUTPUT", options);
  }
}

export class AiProviderError extends ApplicationError {
  public constructor(options?: ErrorOptions) {
    super("Ошибка OpenAI API", "AI_PROVIDER_ERROR", options);
  }
}
