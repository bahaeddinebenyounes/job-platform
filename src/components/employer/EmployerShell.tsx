"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, Building2, Briefcase, Users, Megaphone, Menu, X,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const links = [
  { href: "/employer/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/employer/company", label: "Mon entreprise", icon: Building2 },
  { href: "/employer/jobs", label: "Mes offres", icon: Briefcase },
  { href: "/employer/candidates", label: "Candidats", icon: Users },
  { href: "/employer/posts", label: "Publications", icon: Megaphone },
];

export function EmployerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const Nav = (
    <nav className="flex flex-col gap-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-brand-soft text-brand"
                : "text-muted hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-page text-ink">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/85 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/employer/dashboard" className="font-semibold">Employeur</Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink"
            aria-label="Menu"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-line bg-surface p-4 transition-transform lg:static lg:translate-x-0 ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="mb-6 flex items-center justify-between">
            <Link href="/employer/dashboard" className="text-lg font-semibold tracking-tight">
              Employeur
            </Link>
            <div className="hidden lg:block"><ThemeToggle /></div>
          </div>
          {Nav}
        </aside>

        {open && (
          <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
        )}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}