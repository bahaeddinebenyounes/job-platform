"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";

// userId vient de la session, jamais du formulaire.
export async function toggleFollowAction(fd: FormData) {
  const user = await requireUser();
  const companyId = String(fd.get("companyId") ?? "");
  const slug = String(fd.get("slug") ?? "");
  const key = { userId_companyId: { userId: user.id, companyId } };

  if (await prisma.companyFollow.findUnique({ where: key })) {
    await prisma.companyFollow.delete({ where: key });
  } else if (await prisma.company.count({ where: { id: companyId } })) {
    await prisma.companyFollow.create({ data: { userId: user.id, companyId } });
  }
  revalidatePath(`/companies/${slug}`);
}

export async function toggleLikeAction(fd: FormData) {
  const user = await requireUser();
  const postId = String(fd.get("postId") ?? "");
  const slug = String(fd.get("slug") ?? "");
  const key = { userId_postId: { userId: user.id, postId } };

  if (await prisma.postLike.findUnique({ where: key })) {
    await prisma.postLike.delete({ where: key });
  } else if (await prisma.companyPost.count({ where: { id: postId, isPublished: true } })) {
    await prisma.postLike.create({ data: { userId: user.id, postId } });
  }
  revalidatePath(`/companies/${slug}`);
}