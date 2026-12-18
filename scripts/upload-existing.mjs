// Envoie les fichiers déjà enregistrés localement. Lancer depuis la racine du projet.
import { readdir, readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const { storage } = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const types = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", pdf: "application/pdf" };

for (const [name, isPublic] of [["images", true], ["cvs", false]]) {
  const { error } = await storage.createBucket(name, { public: isPublic });
  if (error && !/already exists/i.test(error.message)) {
    console.log(`Impossible de créer ${name}: ${error.message}`);
  }
}
for (const [dir, bucket, prefix] of [
  ["public/uploads/logos", "images", "logos/"],
  ["public/uploads/posts", "images", "posts/"],
  ["storage/private/cvs", "cvs", ""],
]) {
  for (const file of await readdir(dir).catch(() => [])) {
    const contentType = types[file.split(".").pop()];
    if (!contentType) continue;
    const { error } = await storage.from(bucket)
      .upload(prefix + file, await readFile(`${dir}/${file}`), { contentType, upsert: true });
    console.log(error ? `ÉCHEC ${file}: ${error.message}` : `OK ${file}`);
  }
}