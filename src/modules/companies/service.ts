import { prisma } from "@/lib/prisma";

// Vue publique : on sélectionne explicitement, jamais de "include" complet.
const listSelect = {
  id: true,
  name: true,
  slug: true,
  logoKey: true,
  industry: true,
  employeeCount: true,
  hiringStatus: true,
  place: { select: { name: true } },
} as const;

const activeJobs = () => {
  const now = new Date();
  return {
    status: "PUBLISHED" as const,
    OR: [{ deadline: null }, { deadline: { gte: now } }],
  };
};

export async function searchCompanies(f: { q?: string; industry?: string; placeId?: string }) {
  const rows = await prisma.company.findMany({
    where: {
      slug: { not: null },
      ...(f.q ? { name: { contains: f.q, mode: "insensitive" as const } } : {}),
      ...(f.industry ? { industry: { contains: f.industry, mode: "insensitive" as const } } : {}),
      ...(f.placeId ? { placeId: f.placeId } : {}),
    },
    orderBy: { name: "asc" },
    take: 50,
    select: { ...listSelect, _count: { select: { jobs: { where: activeJobs() } } } },
  });
  return rows;
}

export async function getPublicCompany(slug: string) {
  return prisma.company.findUnique({
    where: { slug },
    select: {
      ...listSelect,
      description: true,
      size: true,
      website: true,
      contactEmail: true,
      hiringNote: true,
      jobs: {
        where: activeJobs(),
        orderBy: { publishedAt: "desc" },
        take: 30,
        select: {
          id: true,
          title: true,
          contractType: true,
          workMode: true,
          publishedAt: true,
          deadline: true,
          place: { select: { name: true } },
          profession: { select: { nameFr: true } },
        },
      },
      posts: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true, type: true, title: true, content: true,
          imageKeys: true, videoUrl: true, createdAt: true,
        },
      },
    },
  });
}

export const listPlaces = () => prisma.place.findMany({ orderBy: { name: "asc" } });