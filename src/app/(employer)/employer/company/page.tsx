import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getEmployerContext } from "@/lib/authz/employer";
import { logoUrl } from "@/lib/storage/logo";
import { getMyCompany } from "@/modules/employer/company/service";
import { HIRING_LABELS } from "@/modules/employer/company/constants";
import { HiringStatusForm } from "@/components/employer/HiringStatusForm";

const BADGE = {
  ACTIVELY_HIRING: "bg-brand-soft text-brand",
  OPEN_TO_APPLICATIONS: "bg-accent-soft text-amber-800",
  NOT_HIRING: "bg-page text-muted",
} as const;

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="rounded-xl border border-line bg-page p-4 text-center hover:border-brand">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </Link>
  );
}

export default async function CompanyPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "EMPLOYER") redirect("/");

  const { companyId } = await getEmployerContext();
  if (!companyId) redirect("/employer/company/new");

  const c = await getMyCompany(companyId);
  const logo = logoUrl(c.logoKey);
  const banner = logoUrl(c.bannerKey);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <header className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="h-36 bg-brand-soft">
          {banner && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={banner} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="flex flex-col gap-4 p-6">
          <div className="-mt-14 flex items-end gap-4">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                alt={`Logo ${c.name}`}
                className="h-24 w-24 rounded-xl border-4 border-surface bg-surface object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-xl border-4 border-surface bg-page text-3xl font-semibold">
                {c.name[0]}
              </div>
            )}
            <div className="flex flex-col gap-2 pb-1">
              <h1 className="text-2xl font-semibold">{c.name}</h1>
              <span
                className={`inline-block self-start rounded-full px-3 py-1 text-xs font-medium ${BADGE[c.hiringStatus]}`}
              >
                {HIRING_LABELS[c.hiringStatus]}
              </span>
            </div>
          </div>

          {c.tagline && <p className="text-sm font-medium">{c.tagline}</p>}
          {c.hiringNote && <p className="text-sm text-muted">{c.hiringNote}</p>}
          <p className="text-sm text-muted">
            {[c.industry, c.employeeCount && `${c.employeeCount} employés`, c.place?.name]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {c.description && <p className="whitespace-pre-line text-sm">{c.description}</p>}

          <div className="flex flex-wrap gap-4 text-sm font-medium">
            {c.slug && (
              <Link href={`/companies/${c.slug}`} className="text-brand hover:underline">
                Voir mon profil public →
              </Link>
            )}
            <Link href="/employer/company/edit" className="text-brand hover:underline">
              Modifier (logo, bannière, slogan)
            </Link>
            <Link href="/employer/posts" className="text-brand hover:underline">
              Publier une actualité
            </Link>
          </div>
        </div>
                <div className="flex gap-4 text-sm font-medium">
          {c.slug && (
            <Link href={`/companies/${c.slug}`} className="text-brand hover:underline">
              Voir mon profil public →
            </Link>
          )}
          <Link href="/employer/company/edit" className="text-brand hover:underline">
            Modifier (logo, bannière, slogan)
          </Link>
        </div>
      </header>

      <section className="grid grid-cols-3 gap-3">
        <Stat label="Abonnés" value={c._count.followers} href="/employer/dashboard" />
        <Stat label="Offres" value={c._count.jobs} href="/employer/jobs" />
        <Stat label="Publications" value={c._count.posts} href="/employer/posts" />
      </section>

      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="mb-3 text-lg font-semibold">Informations (privées)</h2>
        <ul className="flex flex-col gap-1.5 text-sm">
          <li>
            <span className="text-muted">Patente : </span>
            {c.patenteNumber}
          </li>
          {c.phone && (
            <li>
              <span className="text-muted">Téléphone : </span>
              {c.phone}
            </li>
          )}
          {c.contactEmail && (
            <li>
              <span className="text-muted">Email : </span>
              {c.contactEmail}
            </li>
          )}
          {c.website && (
            <li>
              <span className="text-muted">Site : </span>
              {c.website}
            </li>
          )}
          {c.address && (
            <li>
              <span className="text-muted">Adresse : </span>
              {c.address}
            </li>
          )}
        </ul>
        <p className="mt-3 text-xs text-muted">
          La patente, le téléphone et l&apos;adresse ne sont jamais affichés sur le profil public.
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-semibold">Statut de recrutement</h2>
        <HiringStatusForm defaultStatus={c.hiringStatus} defaultNote={c.hiringNote ?? ""} />
      </section>
    </main>
  );
}