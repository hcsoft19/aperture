import Link from "next/link";
import { Camera } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export function PhotographBar({ href, label }: { href: string; label: string }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-border bg-card/95 px-4 py-2 shadow-[0_-8px_24px_rgba(41,35,39,0.06)] backdrop-blur-md lg:hidden">
      <Link
        href={href}
        className={buttonVariants({
          size: "lg",
          className: "w-full min-w-0 max-w-full overflow-hidden",
        })}
      >
        <Camera aria-hidden="true" />
        <span className="min-w-0 truncate">{label}</span>
      </Link>
    </div>
  );
}
