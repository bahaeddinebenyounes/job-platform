import { randomUUID } from "node:crypto";
import path from "node:path";
import { remove, upload } from "./supabase";

export async function savePrivateCandidateCv(buffer: Buffer): Promise<string> {
  const key = `${randomUUID()}.pdf`;
  await upload("cvs", key, buffer, "application/pdf");
  return key;
}

export async function deletePrivateCandidateCv(key: string): Promise<void> {
  await remove("cvs", [path.basename(key)]);
}