import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireEmployerCompanyPage } from "@/lib/authz/pages";
import { postImageUrl } from "@/lib/storage/post-images";
import { PostEditForm } from "@/components/employer/PostEditForm";
import { card, pageTitle, pageSubtitle } from "@/components/ui/styles";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { companyId } = await requireEmployerCompanyPage();

  // companyId dans le where : impossible d'ouvrir la publication d'une autre entreprise.
  const post = await prisma.companyPost.findFirst({ where: { id, companyId } });
  if (!post) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className={pageTitle}>Modifier la publication</h1>
        <p className={pageSubtitle}>Changez le texte, les images ou la vidéo.</p>
      </header>
      <div className={`${card} p-5`}>
        <PostEditForm
          post={{
            id: post.id,
            type: post.type,
            title: post.title,
            content: post.content,
            videoUrl: post.videoUrl,
            images: post.imageKeys.map((k) => ({ key: k, url: postImageUrl(k) })),
          }}
        />
      </div>
    </div>
  );
}