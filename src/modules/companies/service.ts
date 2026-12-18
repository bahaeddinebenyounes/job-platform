import { prisma } from "@/lib/prisma";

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

const activeJobs = () => ({
  status: "PUBLISHED" as const,
  OR: [{ deadline: null }, { deadline: { gte: new Date() } }],
});

export function searchCompanies(f: { q?: string; industry?: string; placeId?: string }) {
  return prisma.company.findMany({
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
}

export async function getPublicCompany(slug: string, viewerId?: string) {
  const company = await prisma.company.findUnique({
    where: { slug },
    select: {
      ...listSelect,
      bannerKey: true,
      tagline: true,
      description: true,
      size: true,
      website: true,
      contactEmail: true,
      hiringNote: true,
      _count: { select: { followers: true } },
      jobs: {
        where: activeJobs(),
        orderBy: { publishedAt: "desc" },
        take: 30,
        select: {
          id: true, title: true, contractType: true, workMode: true, deadline: true,
          place: { select: { name: true } },
          profession: { select: { nameFr: true } },
        },
      },
      posts: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
        take: 30,
        select: {
          id: true, type: true, title: true, content: true,
          imageKeys: true, videoUrl: true, createdAt: true,
          _count: { select: { likes: true } },
          likes: viewerId ? { where: { userId: viewerId }, select: { userId: true } } : false,
        },
      },
    },
  });
  if (!company) return null;

  const following = viewerId
    ? (await prisma.companyFollow.count({ where: { userId: viewerId, companyId: company.id } })) > 0
    : false;

    const isOwner = viewerId
    ? (await prisma.employerProfile.count({ where: { userId: viewerId, companyId: company.id } })) > 0
    : false;

  return { ...company, following, isOwner };
}

export const listPlaces = () => prisma.place.findMany({ orderBy: { name: "asc" } });