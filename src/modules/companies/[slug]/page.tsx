import Link from "next/link";
import { notFound } from "next/navigation";
import { logoUrl } from "@/lib/storage/logo";
import { postImageUrl } from "@/lib/storage/post-images";
import { getPublicCompany } from "@/modules/companies/service";
import { toEmbedUrl } from "@/modules/employer/posts/schemas";
import { HIRING_LABELS } from "@/modules/employer/company/constants";
import { CONTRACT_LABELS, WORK_MODE_LABELS } from "@/modules/employer/jobs/constants";

const BADGE = {
  ACTIVELY_HIRING: "bg-green-100 text-green-800",
  OPEN_TO_APPLICATIONS: "bg-amber-100 text-amber-800",
  NOT_HIRING: "bg-gray-100 text-gray-700",
} as const;

export default async function PublicCompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getPublicCompany(slug);
  if (!c) notFound();
  const logo = logoUrl(c.logoKey);

  return (
    <main className="mx-auto max-w-4xl space-y-8 p-6">
      <header className="space-y-3">
        <div className="flex items-center gap-4">
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt={`Logo ${c.name}`} className="h-24 w-24 rounded-md border object-cover" />
          )}
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold">{c.name}</h1>
            <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${BADGE[c.hiringStatus]}`}>
              {HIRING_LABELS[c.hiringStatus]}
            </span>
            {c.hiringNote && <p className="text-sm text-gray-600">{c.hiringNote}</p>}
          </div>
        </div>

        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {c.industry && <div><dt className="inline font-medium">Secteur : </dt><dd className="inline">{c.industry}</dd></div>}
          {c.employeeCount && <div><dt className="inline font-medium">Effectif : </dt><dd className="inline">{c.employeeCount} employés</dd></div>}
          {c.place && <div><dt className="inline font-medium">Ville : </dt><dd className="inline">{c.place.name}</dd></div>}
          {c.website && (
            <div>
              <dt className="inline font-medium">Site : </dt>
              <dd className="inline">
                <a href={c.website} target="_blank" rel="noopener noreferrer nofollow"
                  className="text-blue-600 hover:underline">{c.website}</a>
              </dd>
            </div>
          )}
          {c.contactEmail && <div><dt className="inline font-medium">Contact : </dt><dd className="inline">{c.contactEmail}</dd></div>}
        </dl>
      </header>

      {c.description && (
        <section className="space-y-2">
          <h2 className="text-lg font-medium">À propos</h2>
          <p className="whitespace-pre-line">{c.description}</p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Offres d&apos;emploi ({c.jobs.length})</h2>
        <ul className="space-y-2">
          {c.jobs.map((j) => (
            <li key={j.id} className="rounded-md border bg-white p-3">
              <p className="font-medium">{j.title}</p>
              <p className="text-sm text-gray-600">
                {[CONTRACT_LABELS[j.contractType], WORK_MODE_LABELS[j.workMode],
                  j.place?.name, j.profession?.nameFr].filter(Boolean).join(" · ")}
              </p>
              {j.deadline && (
                <p className="text-xs text-gray-500">
                  Date limite : {j.deadline.toLocaleDateString("fr-FR")}
                </p>
              )}
            </li>
          ))}
          {c.jobs.length === 0 && <p className="text-sm text-gray-500">Aucune offre ouverte.</p>}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Publications</h2>
        {c.posts.map((p) => {
          const embed = toEmbedUrl(p.videoUrl);
          return (
            <article key={p.id} className="space-y-3 rounded-md border bg-white p-4">
              <span className="text-xs text-gray-500">
                {p.type === "PROJECT" ? "Réalisation" : "Actualité"} · {p.createdAt.toLocaleDateString("fr-FR")}
              </span>
              <h3 className="font-medium">{p.title}</h3>
              <p className="whitespace-pre-line text-sm">{p.content}</p>
              {p.imageKeys.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {p.imageKeys.map((k) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={k} src={postImageUrl(k)} alt={p.title} className="rounded-md border object-cover" />
                  ))}
                </div>
              )}
              {embed && (
                <iframe src={embed} title={p.title} className="aspect-video w-full rounded-md"
                  allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
              )}
            </article>
          );
        })}
        {c.posts.length === 0 && <p className="text-sm text-gray-500">Aucune publication.</p>}
      </section>

      <Link href="/companies" className="text-sm text-blue-600 hover:underline">← Toutes les entreprises</Link>
    </main>
  );
}