import {
  Prisma,
  type PrismaClient,
  type ProcessingJob,
  type ProcessingJobType,
} from "@prisma/client";

export interface EnqueueJobInput {
  organizationId?: string;
  type: ProcessingJobType;
  payload: Prisma.InputJsonValue;
  deduplicationKey: string;
  maxAttempts?: number;
  runAfter?: Date;
}

export class PostgresJobQueue {
  public constructor(private readonly prisma: PrismaClient) {}

  public async enqueue(input: EnqueueJobInput): Promise<ProcessingJob> {
    const create: Prisma.ProcessingJobCreateInput = {
      type: input.type,
      payload: input.payload,
      deduplicationKey: input.deduplicationKey,
      maxAttempts: input.maxAttempts ?? 5,
      runAfter: input.runAfter ?? new Date(),
      ...(input.organizationId === undefined
        ? {}
        : { organization: { connect: { id: input.organizationId } } }),
    };

    return this.prisma.processingJob.upsert({
      where: { deduplicationKey: input.deduplicationKey },
      create,
      update: {},
    });
  }

  /**
   * Захват выполняется одним SQL statement. Конкурирующие worker-процессы
   * пропускают уже заблокированные строки благодаря FOR UPDATE SKIP LOCKED.
   */
  public async claimNext(workerId: string): Promise<ProcessingJob | null> {
    const jobs = await this.prisma.$queryRaw<ProcessingJob[]>(Prisma.sql`
      WITH candidate AS (
        SELECT id
        FROM "ProcessingJob"
        WHERE status = 'PENDING'::"ProcessingJobStatus"
          AND "runAfter" <= NOW()
          AND attempts < "maxAttempts"
        ORDER BY "runAfter" ASC, "createdAt" ASC
        FOR UPDATE SKIP LOCKED
        LIMIT 1
      )
      UPDATE "ProcessingJob" AS job
      SET status = 'PROCESSING'::"ProcessingJobStatus",
          attempts = job.attempts + 1,
          "lockedAt" = NOW(),
          "lockedBy" = ${workerId},
          "lastError" = NULL,
          "updatedAt" = NOW()
      FROM candidate
      WHERE job.id = candidate.id
      RETURNING job.*
    `);

    return jobs[0] ?? null;
  }

  public async markSucceeded(jobId: string, workerId: string): Promise<void> {
    await this.prisma.processingJob.updateMany({
      where: { id: jobId, status: "PROCESSING", lockedBy: workerId },
      data: { status: "SUCCEEDED", lockedAt: null, lockedBy: null, lastError: null },
    });
  }

  public async markFailed(
    job: ProcessingJob,
    workerId: string,
    error: unknown,
    retryDelayMs: number,
  ): Promise<void> {
    const canRetry = job.attempts < job.maxAttempts;
    await this.prisma.processingJob.updateMany({
      where: { id: job.id, status: "PROCESSING", lockedBy: workerId },
      data: {
        status: canRetry ? "PENDING" : "FAILED",
        runAfter: canRetry ? new Date(Date.now() + retryDelayMs) : job.runAfter,
        lockedAt: null,
        lockedBy: null,
        lastError: serializeError(error),
      },
    });
  }

  public async releaseStaleLocks(lockTimeoutMs: number): Promise<number> {
    const cutoff = new Date(Date.now() - lockTimeoutMs);
    const result = await this.prisma.processingJob.updateMany({
      where: { status: "PROCESSING", lockedAt: { lt: cutoff } },
      data: {
        status: "PENDING",
        lockedAt: null,
        lockedBy: null,
        lastError: "Worker lock expired",
        runAfter: new Date(),
      },
    });
    return result.count;
  }
}

function serializeError(error: unknown): string {
  const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return text.slice(0, 4_000);
}
