"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  UserRound,
  FileText,
  Briefcase,
  Sparkles,
  LayoutDashboard,
  Building2,
  Users,
  Newspaper,
} from "lucide-react";

const ICONS = {
  home: Home,
  profile: UserRound,
  cv: FileText,
  applications: Briefcase,
  recommendations: Sparkles,
  dashboard: LayoutDashboard,
  company: Building2,
  jobs: Briefcase,
  candidates: Users,
  posts: Newspaper,
};

export type NavItem = {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  badge?: number;
};

type Props = { items: NavItem[]; variant: "sidebar" | "tabbar" };

export default function NavLinks({ items, variant }: Props) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  if (variant === "tabbar") {
    return (
      <ul className="flex items-stretch justify-around">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2 text-[11px] font-medium transition ${
                  active ? "text-brand" : "text-muted"
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 1.8} />
                {item.label}
                {!!item.badge && <span className="rounded-full bg-red-600 px-1.5 text-[10px] text-white">{item.badge}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = isActive(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-brand-soft text-brand"
                  : "text-muted hover:bg-page hover:text-ink"
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 1.8} />
              {item.label}
                {!!item.badge && <span className="rounded-full bg-red-600 px-1.5 text-[10px] text-white">{item.badge}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}