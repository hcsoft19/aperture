import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

type BackLinkProps = {
  href: string;
  children: ReactNode;
};

export function BackLink({ href, children }: BackLinkProps) {
  return (
    <Link
      href={href}
      className="-ml-2 inline-flex min-h-11 max-w-full items-center gap-1 self-start rounded-lg px-2 text-base font-medium text-primary hover:bg-accent"
    >
      <ChevronLeft aria-hidden="true" className="size-5 shrink-0" />
      <span className="truncate">{children}</span>
    </Link>
  );
}
