import Link from "next/link";
import { Aperture, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { BottomNav } from "@/components/layout/bottom-nav";
import { SideNav } from "@/components/layout/side-nav";
import type { Workspace } from "@/features/access/workspace";
import { APP_NAME } from "@/lib/brand";

type AppShellProps = {
  workspace: Workspace;
  children: ReactNode;
};

export function AppShell({ workspace, children }: AppShellProps) {
  const contextLabel =
    workspace.kind === "staff"
      ? (workspace.activeMembership?.organizationName ?? "Clinic")
      : workspace.kind === "patient"
        ? "Your records"
        : "Set up your clinic";
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1440px]">
        <aside className="hidden w-64 shrink-0 border-r border-border bg-card px-5 py-8 lg:block">
          <Link href="/home" className="mb-10 flex min-h-11 items-center gap-2.5 px-3 text-2xl font-semibold tracking-[-0.05em]">
            <Aperture aria-hidden="true" className="size-7 text-primary" />{APP_NAME}.
          </Link>
          <p className="eyebrow mb-4 px-3 text-muted-foreground">Workspace</p>
          <SideNav kind={workspace.kind} />
          <div className="mt-12 rounded-2xl bg-secondary p-4">
            <ShieldCheck aria-hidden="true" className="mb-3 size-5 text-primary" />
            <p className="text-base font-medium">Care in every detail.</p>
            <p className="mt-2 text-base leading-6 text-muted-foreground">A dedicated space for your clinic’s patient stories.</p>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
            <div className="flex items-center gap-3 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] lg:px-10 lg:py-4">
              <Link href="/home" aria-label={APP_NAME} className="flex min-h-11 shrink-0 items-center gap-2 text-xl font-semibold tracking-[-0.05em] lg:hidden">
                <Aperture aria-hidden="true" className="size-6 text-primary" />
                <span className="hidden sm:inline">{APP_NAME}.</span>
              </Link>
              <p className="min-w-0 flex-1 truncate text-base font-medium">{contextLabel}</p>
              <p className="hidden max-w-[40%] truncate text-base text-muted-foreground sm:block">
                {workspace.user.email ?? "Signed in"}
              </p>
            </div>
          </header>
          <div className="flex-1 px-4 py-5 pb-[calc(6.75rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:py-10 lg:pb-12">{children}</div>
        </div>
      </div>
      <BottomNav kind={workspace.kind} />
    </div>
  );
}
