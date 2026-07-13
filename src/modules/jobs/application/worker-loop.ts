import type { Logger } from "pino";
import type { ProcessingJob, ProcessingJobType } from "@prisma/client";
import { setTimeout as delay } from "node:timers/promises";
import { PostgresJobQueue } from "../infrastructure/postgres-job-queue";

export type JobHandler = (job: ProcessingJob, signal: AbortSignal) => Promise<void>;

export interface WorkerLoopOptions {
  workerId: string;
  pollIntervalMs: number;
  lockTimeoutMs: number;
  batchSize: number;
}

export class WorkerLoop {
  public constructor(
    private readonly queue: PostgresJobQueue,
    private readonly handlers: ReadonlyMap<ProcessingJobType, JobHandler>,
    private readonly logger: Logger,
    private readonly options: WorkerLoopOptions,
  ) {}

  public async run(signal: AbortSignal): Promise<void> {
    this.logger.info({ workerId: this.options.workerId }, "Worker started");
    await this.queue.releaseStaleLocks(this.options.lockTimeoutMs);

    while (!signal.aborted) {
      let processed = 0;
      for (let index = 0; index < this.options.batchSize && !signal.aborted; index += 1) {
        const job = await this.queue.claimNext(this.options.workerId);
        if (job === null) break;
        processed += 1;
        await this.process(job, signal);
      }

      if (processed === 0) {
        await delay(this.options.pollIntervalMs, undefined, { signal }).catch(() => undefined);
      }
    }

    this.logger.info({ workerId: this.options.workerId }, "Worker stopped");
  }

  private async process(job: ProcessingJob, signal: AbortSignal): Promise<void> {
    const handler = this.handlers.get(job.type);
    try {
      if (handler === undefined) {
        throw new Error(`Handler for ${job.type} is not registered`);
      }
      await handler(job, signal);
      await this.queue.markSucceeded(job.id, this.options.workerId);
    } catch (error) {
      const retryDelayMs = Math.min(60_000, 1_000 * 2 ** Math.max(0, job.attempts - 1));
      this.logger.error({ err: error, jobId: job.id, jobType: job.type }, "Job failed");
      await this.queue.markFailed(job, this.options.workerId, error, retryDelayMs);
    }
  }
}
