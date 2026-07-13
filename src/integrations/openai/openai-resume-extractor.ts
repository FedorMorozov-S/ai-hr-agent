import OpenAI from "openai";
import type { Response } from "openai/resources/responses/responses";
import {
  AiIncompleteResponseError,
  AiInvalidStructuredOutputError,
  AiProviderError,
  AiRefusalError,
  AiTimeoutError,
} from "./resume-extraction-errors";
import {
  RESUME_EXTRACTION_SCHEMA_VERSION,
  resumeExtractionJsonSchema,
  resumeExtractionSchema,
} from "./resume-extraction.schema";
import type { ResumeExtractionInput, ResumeExtractionResult, ResumeExtractor } from "./resume-extractor";

const EXTRACTION_INSTRUCTIONS = [
  "Извлеки только факты, явно содержащиеся в резюме.",
  "Не додумывай отсутствующие сведения.",
  "Для каждого навыка, места работы, образования и языка добавь краткое текстовое подтверждение.",
  "Не оценивай кандидата, не рассчитывай балл и не принимай решение о найме.",
  "Не выделяй чувствительные характеристики, не относящиеся к профессиональному опыту.",
].join(" ");

export interface OpenAiResumeExtractorOptions {
  apiKey: string;
  model: string;
  timeoutMs: number;
}

export class OpenAiResumeExtractor implements ResumeExtractor {
  private readonly client: OpenAI;

  public constructor(private readonly options: OpenAiResumeExtractorOptions) {
    this.client = new OpenAI({ apiKey: options.apiKey, timeout: options.timeoutMs, maxRetries: 2 });
  }

  public async extract(input: ResumeExtractionInput, signal?: AbortSignal): Promise<ResumeExtractionResult> {
    const timeoutSignal = AbortSignal.timeout(this.options.timeoutMs);
    const requestSignal = signal === undefined ? timeoutSignal : AbortSignal.any([signal, timeoutSignal]);

    try {
      const response = await this.client.responses.create(
        {
          model: this.options.model,
          store: false,
          instructions: EXTRACTION_INSTRUCTIONS,
          input: [
            {
              role: "user",
              content: [
                {
                  type: "input_file",
                  filename: input.fileName,
                  file_data: `data:${input.mediaType};base64,${input.data.toString("base64")}`,
                },
                {
                  type: "input_text",
                  text: "Извлеки структурированные сведения из приложенного резюме.",
                },
              ],
            },
          ],
          text: {
            format: {
              type: "json_schema",
              name: "resume_extraction",
              description: "Факты и подтверждения, извлечённые из резюме",
              schema: resumeExtractionJsonSchema,
              strict: true,
            },
          },
        },
        { signal: requestSignal },
      );

      assertCompleted(response);
      const refusal = findRefusal(response);
      if (refusal !== null) {
        throw new AiRefusalError(refusal);
      }

      try {
        const data = resumeExtractionSchema.parse(JSON.parse(response.output_text));
        return {
          data,
          model: response.model,
          responseId: response.id,
          schemaVersion: RESUME_EXTRACTION_SCHEMA_VERSION,
        };
      } catch (error) {
        throw new AiInvalidStructuredOutputError({ cause: error });
      }
    } catch (error) {
      if (isKnownExtractionError(error)) throw error;
      if (error instanceof OpenAI.APIConnectionTimeoutError || timeoutSignal.aborted) {
        throw new AiTimeoutError({ cause: error });
      }
      throw new AiProviderError({ cause: error });
    }
  }
}

function assertCompleted(response: Response): void {
  if (response.status === "incomplete") {
    throw new AiIncompleteResponseError(response.incomplete_details?.reason ?? "unknown");
  }
  if (response.status !== "completed") {
    throw new AiProviderError({ cause: new Error(`Unexpected response status: ${response.status ?? "unknown"}`) });
  }
}

function findRefusal(response: Response): string | null {
  for (const item of response.output) {
    if (item.type !== "message") continue;
    for (const content of item.content) {
      if (content.type === "refusal") return content.refusal;
    }
  }
  return null;
}

function isKnownExtractionError(error: unknown): boolean {
  return (
    error instanceof AiRefusalError ||
    error instanceof AiIncompleteResponseError ||
    error instanceof AiInvalidStructuredOutputError ||
    error instanceof AiTimeoutError ||
    error instanceof AiProviderError
  );
}
