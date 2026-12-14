import { prisma } from "@/lib/prisma";
import MatchingProfileEditor from "./MatchingProfileEditor";

export default async function MatchingProfileForm({ userId }: { userId: string }) {
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId },
    include: {
      profession: { select: { nameFr: true } },
      languages: { select: { languageCode: true, level: true } },
      cvs: {
        where: { isActive: true },
        orderBy: { uploadedAt: "desc" },
        take: 1,
        select: { id: true, extractedFields: true },
      },
    },
  });
  if (!profile) return null;

  const [professions, places] = await Promise.all([
    prisma.profession.findMany({ orderBy: { nameFr: "asc" }, select: { nameFr: true } }),
    prisma.place.findMany({
      orderBy: [{ governorate: "asc" }, { name: "asc" }],
      select: { id: true, name: true, governorate: true },
    }),
  ]);
  const languageLevels: Record<string, string> = {};
  for (const language of profile.languages) {
    languageLevels[language.languageCode] = language.level;
  }
  const activeCv = profile.cvs[0];
  const sourceFields = Array.isArray(activeCv?.extractedFields)
    ? activeCv.extractedFields.filter((field): field is string => typeof field === "string")
    : [];

  return (
    <MatchingProfileEditor
      key={activeCv?.id ?? "no-cv"}
      headline={profile.headline ?? ""}
      bio={profile.bio ?? ""}
      professionName={profile.profession?.nameFr ?? ""}
      placeId={profile.placeId ?? ""}
      educationLevel={profile.educationLevel ?? ""}
      visibility={profile.profileVisibility}
      languages={languageLevels}
      professions={professions}
      places={places}
      sourceFields={sourceFields}
    />
  );
}
