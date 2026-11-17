import Link from "next/link";
import { logoUrl } from "@/lib/storage/logo";
import { listPlaces, searchCompanies } from "@/modules/companies/service";
import { HIRING_LABELS } from "@/modules/employer/company/constants";

const sel = "rounded-md border border-gray-300 px-3 py-2 text-sm";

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

      <form className="grid gap-3 sm:grid-cols-4">
        <input name="q" defaultValue={sp.q} placeholder="Nom de l'entreprise" className={sel} />
        <input name="industry" defaultValue={sp.industry} placeholder="Secteur" className={sel} />
        <select name="placeId" defaultValue={sp.placeId ?? ""} className={sel}>
          <option value="">Toutes les villes</option>
          {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white">Rechercher</button>
      </form>

      <p className="text-sm text-gray-600">{companies.length} entreprise(s)</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {companies.map((c) => {
          const logo = logoUrl(c.logoKey);
          return (
            <li key={c.id}>
              <Link href={`/companies/${c.slug}`}
                className="flex gap-4 rounded-md border bg-white p-4 hover:border-blue-500">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="" className="h-14 w-14 rounded-md border object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-md border bg-gray-50 text-lg font-semibold">
                    {c.name[0]}
                  </div>
                )}
                <div className="space-y-1">
                  <p className="font-medium">{c.name}</p>
                  <p className="text-sm text-gray-600">
                    {[c.industry, c.place?.name,
                      c.employeeCount && `${c.employeeCount} employés`].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-xs text-gray-500">
                    {HIRING_LABELS[c.hiringStatus]} · {c._count.jobs} offre(s)
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
        {companies.length === 0 && <p className="text-sm text-gray-500">Aucune entreprise trouvée.</p>}
      </ul>
    </main>
  );
}