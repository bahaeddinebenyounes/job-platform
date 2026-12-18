"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { requireCompany } from "@/lib/authz/employer";
import { deleteLogo, saveLogo } from "@/lib/storage/logo";
import type { FormState } from "./types";

const schema = z.object({
  name: z.string().trim().min(2, "Nom de l'entreprise requis").max(100),
  tagline: z.string().trim().max(120).optional().transform((v) => v || null),
  description: z.string().trim().max(2000).optional().transform((v) => v || null),
});

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const newKeys: string[] = [];
  try {
    const { companyId } = await requireCompany();
    const old = await prisma.company.findUnique({
      where: { id: companyId },
      select: { logoKey: true, bannerKey: true, slug: true },
    });
    const logo = fd.get("logo");
    const banner = fd.get("banner");
    const logoKey = await saveLogo(logo instanceof File ? logo : null);
    if (logoKey) newKeys.push(logoKey);
    const bannerKey = await saveLogo(banner instanceof File ? banner : null);
    if (bannerKey) newKeys.push(bannerKey);

    await prisma.company.update({
      where: { id: companyId },
      data: {
        ...parsed.data,
        ...(logoKey ? { logoKey } : {}),
        ...(bannerKey ? { bannerKey } : {}),
      },
    });
    if (logoKey && old?.logoKey) await deleteLogo(old.logoKey);
    if (bannerKey && old?.bannerKey) await deleteLogo(old.bannerKey);
    revalidatePath("/employer/company");
    if (old?.slug) revalidatePath(`/companies/${old.slug}`);
  } catch (e) {
    for (const k of newKeys) await deleteLogo(k);
    if (e instanceof AppError) return { message: e.message };
    console.error(e);
    return { message: "Une erreur est survenue" };
  }
  redirect("/employer/company");
}