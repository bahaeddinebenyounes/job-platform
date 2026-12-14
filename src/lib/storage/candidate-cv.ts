import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const DIR = path.join(process.cwd(), "storage", "private", "cvs");

export async function savePrivateCandidateCv(buffer: Buffer): Promise<string> {
  const key = `${randomUUID()}.pdf`;
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, key), buffer, { flag: "wx", mode: 0o600 });
  return key;
}

export async function deletePrivateCandidateCv(key: string): Promise<void> {
  await unlink(path.join(DIR, path.basename(key)));
}
