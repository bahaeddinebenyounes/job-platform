import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { logoUrl } from "@/lib/storage/logo";
import { postImageUrl } from "@/lib/storage/post-images";
import { getPublicCompany } from "@/modules/companies/service";
import { toggleFollowAction, toggleLikeAction } from "@/modules/companies/actions";
import { toEmbedUrl } from "@/modules/employer/posts/schemas";
import { HIRING_LABELS } from "@/modules/employer/company/constants";
import { CONTRACT_LABELS, WORK_MODE_LABELS } from "@/modules/employer/jobs/constants";
import { DeletePostButton } from "@/components/companies/DeletePostButton";
import { Pencil } from "lucide-react";

const BADGE = {
  ACTIVELY_HIRING: "bg-brand-soft text-brand",
  OPEN_TO_APPLICATIONS: "bg-accent-soft text-amber-800",
  NOT_HIRING: "bg-page text-muted",
} as const;

const TABS = [
  ["posts", "Publications"],
  ["about", "À propos"],
  ["jobs", "Offres"],
  ["photos", "Photos"],
] as const;

export default async function CompanyProfile({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { slug } = await params;
  const tab = (await searchParams).tab ?? "posts";
  const viewer = await getSessionUser();
  const c = await getPublicCompany(slug, viewer?.id);
  if (!c) notFound();

  const logo = logoUrl(c.logoKey);
  const banner = logoUrl(c.bannerKey);
  const photos = c.posts.flatMap((p) => p.imageKeys);
  const card = "rounded-2xl border border-line bg-surface p-5";

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 pb-10">
      <div className="h-48 overflow-hidden rounded-2xl bg-brand-soft">
        {banner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner} alt="" className="h-full w-full object-cover" />
        )}
      </div>

      <header className="relative -mt-16 flex flex-wrap items-end gap-4 px-6">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={`Logo ${c.name}`} className="h-28 w-28 rounded-full border-4 border-surface bg-surface object-cover" />
        ) : (
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-surface bg-page text-3xl font-semibold">
            {c.name[0]}
          </div>
        )}
        <div className="flex-1 pb-2">
          <h1 className="text-2xl font-semibold">{c.name}</h1>
          {c.tagline && <p className="text-sm text-muted">{c.tagline}</p>}
          <p className="text-sm text-muted">
            {c._count.followers} abonné(s)
            {[c.industry, c.place?.name].filter(Boolean).length > 0 &&
              ` · ${[c.industry, c.place?.name].filter(Boolean).join(" · ")}`}
          </p>
        </div>
        <div className="flex items-center gap-2 pb-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${BADGE[c.hiringStatus]}`}>
            {HIRING_LABELS[c.hiringStatus]}
          </span>
          {viewer ? (
            <form action={toggleFollowAction}>
              <input type="hidden" name="companyId" value={c.id} />
              <input type="hidden" name="slug" value={c.slug ?? ""} />
              <button className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
                c.following ? "border border-line" : "bg-brand text-white"}`}>
                {c.following ? "Abonné ✓" : "Suivre"}
              </button>
            </form>
          ) : (
            <Link href="/login" className="rounded-lg bg-brand px-4 py-1.5 text-sm font-medium text-white">
              Suivre
            </Link>
          )}
        </div>
      </header>

      <nav className="flex gap-6 border-b border-line px-6">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/companies/${slug}?tab=${k}`}
            className={`pb-2 text-sm ${tab === k ? "border-b-2 border-brand font-medium text-brand" : "text-muted"}`}>
            {label}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-5 px-6">
        {tab === "posts" && (
          <>
            {c.posts.map((p) => {
              const embed = toEmbedUrl(p.videoUrl);
              const liked = Array.isArray(p.likes) && p.likes.length > 0;
              return (
                <article key={p.id} className={`${card} flex flex-col gap-3`}>
                                    <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted">
                      {p.type === "PROJECT" ? "Réalisation" : "Actualité"} · {p.createdAt.toLocaleDateString("fr-FR")}
                    </p>
                                        {c.isOwner && (
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/employer/posts/${p.id}/edit`}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-brand transition hover:bg-brand-soft"
                        >
                          <Pencil size={14} /> Modifier
                        </Link>
                        <DeletePostButton postId={p.id} />
                      </div>
                    )}pack
                  </div>
                  <h3 className="font-semibold">{p.title}</h3>
                  <p className="whitespace-pre-line text-sm">{p.content}</p>
                  {p.imageKeys.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {p.imageKeys.map((k) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={k} src={postImageUrl(k)} alt={p.title} className="rounded-lg border border-line object-cover" />
                      ))}
                    </div>
                  )}
                  {embed && (
                    <iframe src={embed} title={p.title} className="aspect-video w-full rounded-lg"
                      allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
                  )}
                  <div className="flex items-center gap-3 border-t border-line pt-2 text-sm">
                    {viewer ? (
                      <form action={toggleLikeAction}>
                        <input type="hidden" name="postId" value={p.id} />
                        <input type="hidden" name="slug" value={c.slug ?? ""} />
                        <button className={liked ? "font-medium text-brand" : "text-muted"}>
                          👍 J&apos;aime
                        </button>
                      </form>
                    ) : (
                      <Link href="/login" className="text-muted">👍 J&apos;aime</Link>
                    )}
                    <span className="text-muted">{p._count.likes}</span>
                  </div>
                </article>
              );
            })}
            {c.posts.length === 0 && <p className="text-sm text-muted">Aucune publication.</p>}
          </>
        )}

        {tab === "about" && (
          <section className={`${card} flex flex-col gap-3 text-sm`}>
            {c.description && <p className="whitespace-pre-line">{c.description}</p>}
            {c.hiringNote && <p className="text-muted">{c.hiringNote}</p>}
            <ul className="flex flex-col gap-1">
              {c.industry && <li><span className="text-muted">Secteur : </span>{c.industry}</li>}
              {c.employeeCount && <li><span className="text-muted">Effectif : </span>{c.employeeCount} employés</li>}
              {c.place && <li><span className="text-muted">Ville : </span>{c.place.name}</li>}
              {c.website && (
                <li>
                  <span className="text-muted">Site : </span>
                  <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="text-brand hover:underline">
                    {c.website}
                  </a>
                </li>
              )}
              {c.contactEmail && <li><span className="text-muted">Contact : </span>{c.contactEmail}</li>}
            </ul>
          </section>
        )}

        {tab === "jobs" && (
          <ul className="flex flex-col gap-2">
            {c.jobs.map((j) => (
              <li key={j.id} className={card}>
                <p className="font-semibold">{j.title}</p>
                <p className="text-sm text-muted">
                  {[CONTRACT_LABELS[j.contractType], WORK_MODE_LABELS[j.workMode], j.place?.name,
                    j.profession?.nameFr].filter(Boolean).join(" · ")}
                </p>
                {j.deadline && (
                  <p className="text-xs text-muted">Date limite : {j.deadline.toLocaleDateString("fr-FR")}</p>
                )}
              </li>
            ))}
            {c.jobs.length === 0 && <p className="text-sm text-muted">Aucune offre ouverte.</p>}
          </ul>
        )}

        {tab === "photos" && (
          <div className="grid grid-cols-3 gap-2">
            {photos.map((k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={k} src={postImageUrl(k)} alt="" className="aspect-square rounded-lg border border-line object-cover" />
            ))}
            {photos.length === 0 && <p className="text-sm text-muted">Aucune photo.</p>}
          </div>
        )}
      </div>

      <p className="px-6">
        <Link href="/companies" className="text-sm text-brand hover:underline">← Toutes les entreprises</Link>
      </p>
    </main>
  );
}