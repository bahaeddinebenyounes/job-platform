import { prisma } from "@/lib/prisma";

type ProfessionClient = Pick<typeof prisma, "profession">;

export async function resolveProfessionName(
  name: string,
  client: ProfessionClient = prisma,
): Promise<string | null> {
  const normalized = name.trim().replace(/\s+/g, " ");
  if (!normalized) return null;

  const profession = await client.profession.findFirst({
    where: { nameFr: { equals: normalized, mode: "insensitive" } },
    select: { id: true },
  });
  if (profession) return profession.id;

  const baseSlug = normalized
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "profession";
  let slug = baseSlug;
  let suffix = 2;
  while (await client.profession.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${baseSlug}-${suffix++}`;
  }
  const created = await client.profession.create({
    data: { nameFr: normalized, slug, category: "AUTRE" },
    select: { id: true },
  });
  return created.id;
}

export async function resolveSkillNames(names: string[]): Promise<string[]> {
  const normalizedNames = new Set(
    names.map((name) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase()).filter(Boolean),
  );
  if (normalizedNames.size === 0) return [];

  const skills = await prisma.skill.findMany({
    select: { id: true, name: true, aliases: true },
  });
  return skills
    .filter((skill) =>
      [skill.name, ...skill.aliases].some((name) =>
        normalizedNames.has(name.trim().replace(/\s+/g, " ").toLocaleLowerCase()),
      ),
    )
    .map((skill) => skill.id);
}
