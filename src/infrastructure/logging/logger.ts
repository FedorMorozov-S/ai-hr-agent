import pino, { type Logger } from "pino";

const REDACTED_PATHS = [
  "req.headers.authorization",
  "telegramBotToken",
  "openAiApiKey",
  "candidate.email",
  "candidate.phone",
  "resume.content",
  "payload.resume",
  "payload.answers",
];

export function createLogger(level = "info"): Logger {
  return pino({
    level,
    redact: {
      paths: REDACTED_PATHS,
      censor: "[REDACTED]",
    },
  });
}
