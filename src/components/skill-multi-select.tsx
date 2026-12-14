"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

export type SkillOption = { id: string; name: string };

type Props = {
  options: SkillOption[];
  name?: string;               // nom du champ envoyé au formulaire
  defaultSelected?: string[];  // ids déjà choisis
  label?: string;
  placeholder?: string;
};

const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function SkillMultiSelect({
  options,
  name = "skillIds",
  defaultSelected = [],
  label = "Compétences",
  placeholder = "Rechercher une compétence…",
}: Props) {
  const [selected, setSelected] = useState<string[]>(defaultSelected);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);          // ligne surlignée
  const [navigated, setNavigated] = useState(false); // l'utilisateur a utilisé les flèches
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  // Ferme la liste quand on clique à l'extérieur.
  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return options.filter((o) => !q || normalize(o.name).includes(q));
  }, [options, query]);

  // Garde la ligne surlignée visible pendant la navigation au clavier.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  const choose = (id: string) => {
    toggle(id);
    setQuery("");
    setActive(0);
    setNavigated(false);
  };

  return (
    <div ref={rootRef} className="relative flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>

      {/* Valeurs envoyées avec le formulaire */}
      {selected.map((id) => (
        <input key={id} type="hidden" name={name} value={id} />
      ))}

      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-1.5 focus-within:ring-2 focus-within:ring-brand/40">
        {selected.map((id) => (
          <span
            key={id}
            className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand"
          >
            {byId.get(id)?.name ?? id}
            <button
              type="button"
              onClick={() => toggle(id)}
              aria-label={`Retirer ${byId.get(id)?.name ?? id}`}
              className="rounded-full px-1 leading-none hover:bg-brand/10"
            >
              ×
            </button>
          </span>
        ))}
        <input
          type="text"
          value={query}
          placeholder={selected.length === 0 ? placeholder : "Ajouter…"}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setNavigated(false);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              setNavigated(false);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setNavigated(true);
              setActive((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setNavigated(true);
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              // Choisit une compétence seulement si l'utilisateur est en train de chercher ;
              // sinon Entrée envoie le formulaire (lance la recherche).
              if (open && (query.trim() !== "" || navigated) && filtered[active]) {
                e.preventDefault();
                choose(filtered[active].id);
              }
            } else if (e.key === "Backspace" && query === "" && selected.length > 0) {
              setSelected((current) => current.slice(0, -1));
            }
          }}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[active] ? `${listId}-${active}` : undefined}
          aria-label={label}
          className="min-w-32 flex-1 bg-transparent px-1 py-1 text-sm outline-none"
        />
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => setSelected([])}
            className="px-2 text-xs text-muted hover:underline"
          >
            Tout effacer
          </button>
        )}
      </div>

      {open && (
        <div className="absolute top-full z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
          <ul
            id={listId}
            ref={listRef}
            role="listbox"
            aria-multiselectable="true"
            className="max-h-64 overflow-y-auto py-1"
          >
            {filtered.length === 0 && (
              <li className="px-3 py-2 text-sm text-muted">Aucune compétence trouvée.</li>
            )}
            {filtered.map((option, index) => {
              const isSelected = selected.includes(option.id);
              const isActive = index === active;
              return (
                <li
                  key={option.id}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  data-active={isActive}
                  // mousedown + preventDefault : le champ de recherche garde le focus
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(option.id)}
                  onMouseEnter={() => setActive(index)}
                  className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm ${
                    isActive ? "bg-brand-soft" : ""
                  }`}
                >
                  <span>{option.name}</span>
                  {isSelected && <span className="text-brand">✓</span>}
                </li>
              );
            })}
          </ul>
          <div className="border-t border-line px-3 py-1.5 text-xs text-muted">
            {selected.length} sélectionnée(s) · {filtered.length} affichée(s)
          </div>
        </div>
      )}
    </div>
  );
}