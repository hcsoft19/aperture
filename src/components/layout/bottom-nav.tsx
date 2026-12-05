"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { WorkspaceKind } from "@/features/access/kind";
import { navigationFor } from "@/features/navigation/config";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav({ kind }: { kind: WorkspaceKind }) {
  const pathname = usePathname();
  const items = navigationFor(kind);
  const columns =
    items.length === 5
      ? "grid-cols-5"
      : items.length === 2
        ? "grid-cols-2"
        : items.length === 3
          ? "grid-cols-3"
          : "grid-cols-4";

  return (
    <nav
      aria-label="Workspace"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(41,35,39,0.06)] backdrop-blur-md lg:hidden"
    >
      <ul className={cn("grid w-full", columns)}>
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 px-0.5 py-1.5 text-sm font-medium leading-tight",
                  active
                    ? "border-primary font-semibold text-primary"
                    : "border-transparent text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full",
                    active && "bg-accent",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
