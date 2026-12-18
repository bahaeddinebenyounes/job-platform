import { createClient } from "@supabase/supabase-js";

// Côté serveur uniquement : la clé secrète ne doit jamais atteindre le navigateur.
function bucket(name: "images" | "cvs") {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant");
  return createClient(url, key, { auth: { persistSession: false } }).storage.from(name);
}

export async function upload(name: "images" | "cvs", path: string, body: Buffer, contentType: string) {
  const { error } = await bucket(name).upload(path, body, { contentType });
  if (error) throw new Error(`Envoi du fichier impossible : ${error.message}`);
}

export async function remove(name: "images" | "cvs", paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await bucket(name).remove(paths);
  if (error) throw new Error(`Suppression impossible : ${error.message}`);
}

export const publicUrl = (path: string) =>
  `${process.env.SUPABASE_URL}/storage/v1/object/public/images/${path}`;