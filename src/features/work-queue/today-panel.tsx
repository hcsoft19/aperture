import Link from "next/link";
import { Camera, ChevronRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

import type { TodayBoard } from "./today";

const SHORTCUTS = [
  { href: "/clinic/queue", label: "Work queue" },
  { href: "/clinic/reminders", label: "Reminders" },
  { href: "#clinic-photographs", label: "Review photographs" },
] as const;

export function TodayPanel({ board }: { board: TodayBoard }) {
  return (
    <section aria-labelledby="today-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-primary">Clinic day</p>
          <h1 id="today-heading" className="text-2xl font-semibold tracking-tight">
            Today
          </h1>
          <p className="mt-2 max-w-prose text-base leading-7 text-muted-foreground">
            Finish a draft, record consent, or start photographs for the next patient.
          </p>
        </div>
        <Link
          href="/capture"
          className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}
        >
          <Camera aria-hidden="true" />
          New capture
        </Link>
      </div>
      <ul className="grid grid-cols-3 gap-2">
        <CountLink
          href="/clinic/queue#work-queue-incomplete"
          value={board.drafts}
          label="Drafts"
          unavailableLabel="Drafts unavailable"
        />
        <CountLink
          href="/clinic/queue#work-queue-consent"
          value={board.consent}
          label="Missing"
          unavailableLabel="Consent list unavailable"
        />
        <CountLink
          href="/clinic/reminders"
          value={board.due}
          label="Due"
          unavailableLabel="Reminders unavailable"
        />
      </ul>
      {board.clear ? (
        <p className="rounded-2xl bg-secondary px-5 py-6 text-base leading-7 text-foreground">
          Nothing is waiting. Open a chart or start a capture when the next patient is ready.
        </p>
      ) : board.actions.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {board.actions.map((action) => (
            <li key={action.id}>
              <Link
                href={action.href}
                className="flex min-h-14 items-center gap-3 rounded-xl bg-card px-4 py-3 text-base leading-6 ring-1 ring-foreground/10 transition-colors hover:bg-secondary active:bg-secondary"
              >
                <span className="min-w-0 flex-1">{action.label}</span>
                <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {board.note ? (
        <p role="status" className="text-base leading-7 text-muted-foreground">
          {board.note}
        </p>
      ) : null}
      <nav aria-label="Today shortcuts" className="grid gap-2 sm:grid-cols-3">
        {SHORTCUTS.map((shortcut) => (
          <Link
            key={shortcut.href}
            href={shortcut.href}
            className={buttonVariants({ size: "lg", variant: "outline", className: "w-full" })}
          >
            {shortcut.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}

function countName(value: number, label: string) {
  if (label === "Drafts") {
    return value === 1 ? "1 draft" : `${value} drafts`;
  }
  if (label === "Missing") {
    return value === 1 ? "1 chart missing consent" : `${value} charts missing consent`;
  }
  return value === 1 ? "1 due reminder" : `${value} due reminders`;
}

function CountLink({
  href,
  value,
  label,
  unavailableLabel,
}: {
  href: string;
  value: number | null;
  label: string;
  unavailableLabel: string;
}) {
  const unavailable = value === null;

  return (
    <li>
      <Link
        href={href}
        aria-label={unavailable ? unavailableLabel : countName(value, label)}
        className="flex min-h-16 flex-col items-center justify-center rounded-2xl bg-card px-2 py-2 text-center ring-1 ring-foreground/10 transition-colors hover:bg-secondary active:bg-secondary"
      >
        <span className="text-2xl font-semibold tabular-nums text-primary">
          {unavailable ? "–" : value}
        </span>
        <span className="text-base text-muted-foreground">{label}</span>
      </Link>
    </li>
  );
}
