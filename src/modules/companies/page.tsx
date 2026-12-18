import Link from "next/link";
import { logoUrl } from "@/lib/storage/logo";
import { listPlaces, searchCompanies } from "@/modules/companies/service";
import { HIRING_LABELS } from "@/modules/employer/company/constants";
import { CompanyFilters } from "@/components/companies/CompanyFilters";

export default async function CompaniesPage({ searchParams }: {
  searchParams: Promise<{ q?: string; industry?: string; placeId?: string }>;
}) {
  const sp = await searchParams;
  const [companies, places] = await Promise.all([
    searchCompanies({
      q: sp.q?.trim() || undefined,
      industry: sp.industry?.trim() || undefined,
      placeId: sp.placeId || undefined,
    }),
    listPlaces(),
  ]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Entreprises</h1>

      <CompanyFilters
        initial={{ q: sp.q ?? "", industry: sp.industry ?? "", placeId: sp.placeId ?? "" }}
        places={places.map((p) => ({ id: p.id, name: p.name }))}
      />

      <p className="text-sm text-muted">{companies.length} entreprise(s)</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {companies.map((c) => {
          const logo = logoUrl(c.logoKey);
          return (
            <li key={c.id}>
              <Link href={`/companies/${c.slug}`}
                className="flex gap-4 rounded-md border border-line bg-surface p-4 hover:border-brand">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="" className="h-14 w-14 rounded-md border border-line object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-md border border-line bg-surface-2 text-lg font-semibold">
                    {c.name[0]}
                  </div>
                )}
                <div className="space-y-1">
                  <p className="font-medium">{c.name}</p>
                  <p className="text-sm text-muted">
                    {[c.industry, c.place?.name,
                      c.employeeCount && `${c.employeeCount} employés`].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-xs text-muted">
                    {HIRING_LABELS[c.hiringStatus]} · {c._count.jobs} offre(s)
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
        {companies.length === 0 && <p className="text-sm text-muted">Aucune entreprise trouvée.</p>}
      </ul>
    </main>
  );
}