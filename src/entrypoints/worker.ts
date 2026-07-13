import { loadEnv } from "../infrastructure/config/env";
import { createPrismaClient } from "../infrastructure/database/prisma";
import { createLogger } from "../infrastructure/logging/logger";
import { WorkerLoop } from "../modules/jobs/application/worker-loop";
import { PostgresJobQueue } from "../modules/jobs/infrastructure/postgres-job-queue";

async function main(): Promise<void> {
  const env = loadEnv();
  const logger = createLogger(env.LOG_LEVEL);
  const prisma = createPrismaClient();
  const abortController = new AbortController();

  const stop = (): void => abortController.abort();
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  const worker = new WorkerLoop(
    new PostgresJobQueue(prisma),
    new Map(),
    logger,
    {
      workerId: env.WORKER_ID,
      pollIntervalMs: env.WORKER_POLL_INTERVAL_MS,
      lockTimeoutMs: env.WORKER_LOCK_TIMEOUT_MS,
      batchSize: env.WORKER_BATCH_SIZE,
    },
  );

  try {
    await worker.run(abortController.signal);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  createLogger().fatal({ err: error }, "Worker process failed");
  process.exitCode = 1;
});
