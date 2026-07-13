export interface StoredFile {
  key: string;
  sizeBytes: number;
}

export interface SaveFileInput {
  data: Buffer;
  extension: string;
}

export interface FileStorage {
  save(input: SaveFileInput): Promise<StoredFile>;
  read(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
