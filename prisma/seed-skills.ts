import { prisma } from "../src/lib/prisma";
import { SKILLS } from "../src/modules/matching/skill-catalog";

export { SKILLS };

async function main() {
  let created = 0, updated = 0;
  for (const [name, aliases] of Object.entries(SKILLS)) {
    const existing = await prisma.skill.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) {
      await prisma.skill.update({ where: { id: existing.id }, data: { aliases } });
      updated++;
    } else {
      await prisma.skill.create({ data: { name, aliases } });
      created++;
    }
  }
  console.log(`Référentiel : ${created} créées, ${updated} mises à jour.`);
}

main().finally(() => prisma.$disconnect());