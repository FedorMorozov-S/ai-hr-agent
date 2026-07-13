import { randomUUID } from "node:crypto";
import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import type { FileStorage, SaveFileInput, StoredFile } from "./file-storage";
import { StoredFileNotFoundError, StoredFileReadError, StoredFileWriteError } from "./file-storage-errors";

export class LocalFileStorage implements FileStorage {
  private readonly root: string;

  public constructor(root: string) {
    this.root = resolve(root);
  }

  public async save(input: SaveFileInput): Promise<StoredFile> {
    const extension = normalizeExtension(input.extension);
    const key = `${randomUUID()}.${extension}`;
    const path = this.resolveKey(key);

    try {
      await mkdir(this.root, { recursive: true });
      await writeFile(path, input.data, { flag: "wx", mode: 0o600 });
      return { key, sizeBytes: input.data.byteLength };
    } catch (error) {
      throw new StoredFileWriteError({ cause: error });
    }
  }

  public async read(key: string): Promise<Buffer> {
    const path = this.resolveKey(key);
    try {
      return await readFile(path);
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") {
        throw new StoredFileNotFoundError(key, { cause: error });
      }
      throw new StoredFileReadError(key, { cause: error });
    }
  }

  public async delete(key: string): Promise<void> {
    await rm(this.resolveKey(key), { force: true });
  }

  public async exists(key: string): Promise<boolean> {
    try {
      await access(this.resolveKey(key));
      return true;
    } catch {
      return false;
    }
  }

  private resolveKey(key: string): string {
    if (!/^[0-9a-f-]+\.(pdf|doc|docx)$/i.test(key)) {
      throw new StoredFileReadError(key);
    }

    const path = resolve(this.root, key);
    if (!path.startsWith(`${this.root}${sep}`)) {
      throw new StoredFileReadError(key);
    }
    return path;
  }
}

function normalizeExtension(extension: string): string {
  const normalized = extension.toLowerCase().replace(/^\./, "");
  if (!/^(pdf|doc|docx)$/.test(normalized)) {
    throw new StoredFileWriteError();
  }
  return normalized;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
