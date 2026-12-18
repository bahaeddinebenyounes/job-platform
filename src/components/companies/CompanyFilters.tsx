"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { field } from "@/components/ui/styles";

type Place = { id: string; name: string };
type Values = { q: string; industry: string; placeId: string };

export function CompanyFilters({ initial, places }: { initial: Values; places: Place[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [v, setV] = useState<Values>(initial);
  const [pending, startTransition] = useTransition();
  const first = useRef(true);

  // Filtre pendant la frappe : 300 ms après la dernière touche, on met à jour l'URL.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (v.q.trim()) p.set("q", v.q.trim());
      if (v.industry.trim()) p.set("industry", v.industry.trim());
      if (v.placeId) p.set("placeId", v.placeId);
      const qs = p.toString();
      startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    }, 300);
    return () => clearTimeout(t);
  }, [v, pathname, router]);

  const set = (k: keyof Values) => (value: string) => setV((s) => ({ ...s, [k]: value }));

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-3">
      <div className="relative">
        <Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={v.q}
          onChange={(e) => set("q")(e.target.value)}
          placeholder="Rechercher une entreprise par nom…"
          aria-label="Rechercher une entreprise"
          autoComplete="off"
          className="w-full rounded-2xl border border-line-strong bg-surface py-3.5 pl-12 pr-12 text-base text-ink shadow-[var(--shadow-card)] outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/25 [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted">
          {pending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : v.q ? (
            <button type="button" onClick={() => set("q")("")} aria-label="Effacer la recherche" className="hover:text-ink">
              <X size={18} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          value={v.industry}
          onChange={(e) => set("industry")(e.target.value)}
          placeholder="Secteur (ex : Informatique)"
          aria-label="Secteur"
          autoComplete="off"
          className={field}
        />
        <select value={v.placeId} onChange={(e) => set("placeId")(e.target.value)} aria-label="Ville" className={field}>
          <option value="">Toutes les villes</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
    </form>
  );
}