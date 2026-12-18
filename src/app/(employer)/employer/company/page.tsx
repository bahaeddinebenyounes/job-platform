import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, Pencil, Plus, Users, Briefcase, Megaphone, ShieldCheck } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getEmployerContext } from "@/lib/authz/employer";
import { logoUrl } from "@/lib/storage/logo";
import { getMyCompany } from "@/modules/employer/company/service";
import { HIRING_LABELS } from "@/modules/employer/company/constants";
import { HiringStatusForm } from "@/components/employer/HiringStatusForm";
import { btnPrimary, btnSecondary, card, badge } from "@/components/ui/styles";

const BADGE = {
  ACTIVELY_HIRING: "bg-brand-soft text-brand",
  OPEN_TO_APPLICATIONS: "bg-warning-soft text-warning",
  NOT_HIRING: "bg-surface-2 text-muted",
} as const;

function Stat({ label, value, href, icon: Icon }: {
  label: string; value: number; href: string; icon: React.ElementType;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-surface p-4 text-center transition hover:border-brand hover:shadow-[var(--shadow-card)]"
    >
      <Icon size={18} className="text-muted" />
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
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
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className={`${card} overflow-hidden`}>
        <div className="h-36 bg-gradient-to-r from-brand-soft via-accent-soft to-brand-soft">
          {banner && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={banner} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="flex flex-col gap-4 p-6">
          <div className="-mt-16 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logo} alt={`Logo ${c.name}`}
                  className="h-24 w-24 rounded-2xl border-4 border-surface bg-surface object-cover shadow"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-surface bg-surface text-3xl font-semibold shadow">
                  {c.name[0]}
                </div>
              )}
              <div className="flex flex-col gap-2 pb-1">
                <h1 className="text-2xl font-semibold tracking-tight">{c.name}</h1>
                <span className={`${badge} self-start ${BADGE[c.hiringStatus]}`}>
                  {HIRING_LABELS[c.hiringStatus]}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link href="/employer/posts" className={btnPrimary}>
                <Plus size={16} /> Publier
              </Link>
              <Link href="/employer/company/edit" className={btnSecondary}>
                <Pencil size={16} /> Modifier le profil
              </Link>
              {c.slug && (
                <Link href={`/companies/${c.slug}`} className={btnSecondary}>
                  <ExternalLink size={16} /> Voir ma page
                </Link>
              )}
            </div>
          </div>

          {c.tagline && <p className="text-sm font-medium">{c.tagline}</p>}
          {c.hiringNote && <p className="text-sm text-muted">{c.hiringNote}</p>}
          <p className="text-sm text-muted">
            {[c.industry, c.employeeCount && `${c.employeeCount} employés`, c.place?.name]
              .filter(Boolean).join(" · ")}
          </p>
          {c.description && <p className="whitespace-pre-line text-sm">{c.description}</p>}
        </div>
      </header>

      <section className="grid grid-cols-3 gap-3">
        <Stat icon={Users} label="Abonnés" value={c._count.followers} href="/employer/dashboard" />
        <Stat icon={Briefcase} label="Offres" value={c._count.jobs} href="/employer/jobs" />
        <Stat icon={Megaphone} label="Publications" value={c._count.posts} href="/employer/posts" />
      </section>

      <section className={`${card} p-6`}>
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck size={18} className="text-muted" />
          <h2 className="text-lg font-semibold">Informations (privées)</h2>
        </div>
        <ul className="flex flex-col gap-1.5 text-sm">
          <li><span className="text-muted">Patente : </span>{c.patenteNumber}</li>
          {c.phone && <li><span className="text-muted">Téléphone : </span>{c.phone}</li>}
          {c.contactEmail && <li><span className="text-muted">Email : </span>{c.contactEmail}</li>}
          {c.website && <li><span className="text-muted">Site : </span>{c.website}</li>}
          {c.address && <li><span className="text-muted">Adresse : </span>{c.address}</li>}
        </ul>
        <p className="mt-3 text-xs text-muted">
          La patente, le téléphone et l&apos;adresse ne sont jamais affichés sur le profil public.
        </p>
      </section>

      <section className={`${card} flex flex-col gap-3 p-6`}>
        <h2 className="text-lg font-semibold">Statut de recrutement</h2>
        <HiringStatusForm defaultStatus={c.hiringStatus} defaultNote={c.hiringNote ?? ""} />
      </section>
    </div>
  );
}