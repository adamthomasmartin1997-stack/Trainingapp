"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const TABS = [
  { href: "/", label: "Today" },
  { href: "/history", label: "History" },
  { href: "/food", label: "Food" },
  { href: "/plans", label: "Plans" },
  { href: "/progress", label: "Progress" },
] as const;

export function isActiveTab(pathname: string, href: string) {
  // Logging belongs to Today.
  if (href === "/") return pathname === "/" || pathname === "/log" || pathname.startsWith("/log/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="card mx-4 mb-[max(14px,env(safe-area-inset-bottom))] mt-2 flex h-[60px] gap-1 p-[5px]"
    >
      {TABS.map((tab) => {
        const active = isActiveTab(pathname, tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-0 flex-1 items-center justify-center rounded-lg text-[11px] font-bold uppercase tracking-[0.04em] ${
              active ? "bg-accent text-white" : "text-muted"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
