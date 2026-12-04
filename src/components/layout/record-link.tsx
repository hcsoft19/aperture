import Link from "next/link";
import { ChevronRight } from "lucide-react";

type RecordLinkProps = {
  href: string;
  title: string;
  detail?: string | null;
};

export function RecordLink({ href, title, detail }: RecordLinkProps) {
  return (
    <Link
      href={href}
      className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 text-base ring-1 ring-foreground/10 transition-colors hover:bg-secondary active:bg-secondary"
    >
      <span className="min-w-0">
        <span className="block font-medium">{title}</span>
        {detail ? (
          <span className="mt-0.5 block text-base leading-6 text-muted-foreground">
            {detail}
          </span>
        ) : null}
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
    </Link>
  );
}
