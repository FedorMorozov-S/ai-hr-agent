import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.string().default("info"),
  DATABASE_URL: z.string().min(1),
  TELEGRAM_BOT_TOKEN: z.string().min(1),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: z.string().min(1),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().positive().default(60_000),
  WORKER_ID: z.string().min(1).default("worker-local-1"),
  WORKER_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(1_000),
  WORKER_LOCK_TIMEOUT_MS: z.coerce.number().int().positive().default(300_000),
  WORKER_BATCH_SIZE: z.coerce.number().int().min(1).max(10).default(1),
  FILE_STORAGE_ROOT: z.string().min(1).default("./storage"),
  MAX_RESUME_FILE_BYTES: z.coerce.number().int().positive().max(10 * 1024 * 1024).default(10 * 1024 * 1024),
  ORGANIZATION_SLUG: z.string().min(1),
  VACANCIES_CONFIG_PATH: z.string().min(1).default("./config/vacancies.example.yaml"),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  return envSchema.parse(source);
}
