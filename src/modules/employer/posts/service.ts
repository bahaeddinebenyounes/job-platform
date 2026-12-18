import { prisma } from "@/lib/prisma";
import { AppError, notFound } from "@/lib/errors";
import { MAX_IMAGES, deletePostImages } from "@/lib/storage/post-images";
import type { PostInput } from "./schemas";

export const listPosts = (companyId: string) =>
  prisma.companyPost.findMany({ where: { companyId }, orderBy: { createdAt: "desc" }, take: 50 });

export const createPost = (companyId: string, data: PostInput, imageKeys: string[]) =>
  prisma.companyPost.create({ data: { ...data, companyId, imageKeys } });

export async function deletePost(companyId: string, id: string) {
  const post = await prisma.companyPost.findFirst({ where: { id, companyId } });
  if (!post) throw notFound(); // inexistant OU d'une autre entreprise
  await prisma.companyPost.delete({ where: { id } });
  await deletePostImages(post.imageKeys);
}
export async function updatePost(
  companyId: string,
  id: string,
  data: PostInput,
  keepKeys: string[],
  newKeys: string[],
) {
  const post = await prisma.companyPost.findFirst({ where: { id, companyId } });
  if (!post) throw notFound(); // inexistant OU d'une autre entreprise

  // On ne garde que des clés qui appartiennent vraiment à cette publication.
  const kept = post.imageKeys.filter((k) => keepKeys.includes(k));
  const removed = post.imageKeys.filter((k) => !kept.includes(k));
  if (kept.length + newKeys.length > MAX_IMAGES)
    throw new AppError(400, "TOO_MANY", `${MAX_IMAGES} images maximum`);

  await prisma.companyPost.update({
    where: { id },
    data: {
      type: data.type,
      title: data.title,
      content: data.content,
      videoUrl: data.videoUrl ?? null, // null = retirer la vidéo
      imageKeys: [...kept, ...newKeys],
    },
  });
  await deletePostImages(removed);
}