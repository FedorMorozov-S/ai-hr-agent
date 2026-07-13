import { Bot } from "grammy";
import { loadEnv } from "../infrastructure/config/env";
import { createLogger } from "../infrastructure/logging/logger";

async function main(): Promise<void> {
  const env = loadEnv();
  const logger = createLogger(env.LOG_LEVEL);
  const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

  bot.command("start", async (context) => {
    await context.reply("AI HR Agent запущен. Сценарий кандидата будет добавлен следующим этапом.");
  });

  bot.catch((error) => {
    logger.error({ err: error.error, updateId: error.ctx.update.update_id }, "Telegram update failed");
  });

  const stop = (): void => {
    void bot.stop();
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  await bot.start({
    onStart: (info) => logger.info({ username: info.username }, "Bot started"),
  });
}

main().catch((error: unknown) => {
  createLogger().fatal({ err: error }, "Bot process failed");
  process.exitCode = 1;
});
