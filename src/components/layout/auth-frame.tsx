import Link from "next/link";
import { Aperture, ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { APP_NAME } from "@/lib/brand";

type AuthFrameProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthFrame({ title, description, children, footer }: AuthFrameProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/50">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-card/95 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-10">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-xl font-semibold tracking-[-0.05em] sm:text-2xl">
          <Aperture aria-hidden="true" className="size-6 text-primary sm:size-7" />{APP_NAME}.
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-base font-medium text-muted-foreground hover:bg-accent hover:text-primary">
          <ArrowLeft aria-hidden="true" className="size-5" />
          Back
        </Link>
      </header>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-start px-4 py-6 sm:justify-center sm:py-10">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm shadow-primary/5 sm:p-9">
          <p className="eyebrow mb-4 text-primary">Your practice, connected</p>
          <h1 className="editorial-title text-3xl sm:text-4xl">{title}</h1>
          <p className="mt-2 text-base leading-7 text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
        <div className="mt-6 pb-[env(safe-area-inset-bottom)] text-center text-base text-muted-foreground">{footer}</div>
      </div>
    </div>
  );
}
