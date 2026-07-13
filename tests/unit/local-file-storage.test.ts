import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LocalFileStorage } from "../../src/integrations/storage/local-file-storage";

const directories: string[] = [];

afterEach(async () => {
  await Promise.all(directories.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

describe("LocalFileStorage", () => {
  it("stores, reads and deletes a file by an opaque key", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ai-hr-agent-"));
    directories.push(directory);
    const storage = new LocalFileStorage(directory);
    const data = Buffer.from("%PDF-1.7 test");

    const stored = await storage.save({ data, extension: "pdf" });

    await expect(storage.read(stored.key)).resolves.toEqual(data);
    await expect(storage.exists(stored.key)).resolves.toBe(true);
    await storage.delete(stored.key);
    await expect(storage.exists(stored.key)).resolves.toBe(false);
  });
});
