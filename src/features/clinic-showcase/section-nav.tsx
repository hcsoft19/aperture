import Link from "next/link";
import { ChevronRight } from "lucide-react";

const GROUPS = [
  {
    id: "page",
    title: "On this page",
    items: [
      {
        href: "#profile",
        title: "Profile",
        detail: "Name, contact, and the page patients can open",
      },
      {
        href: "#public-gallery",
        title: "Public gallery",
        detail: "Results you choose to show",
      },
    ],
  },
  {
    id: "today",
    title: "Today",
    items: [
      {
        href: "/clinic/queue",
        title: "Work queue",
        detail: "Drafts, consent, and finished sessions",
      },
      {
        href: "/clinic/reminders",
        title: "Reminders",
        detail: "Follow-ups that are due",
      },
    ],
  },
  {
    id: "practice",
    title: "Practice",
    items: [
      {
        href: "/clinic/guidelines",
        title: "Guidelines",
        detail: "How photographs are framed",
      },
      {
        href: "/clinic/templates",
        title: "Treatments",
        detail: "Reusable treatment templates",
      },
      {
        href: "/clinic/catalog",
        title: "Lists",
        detail: "Procedures, products, and areas",
      },
      {
        href: "/clinic/reports",
        title: "Reports",
        detail: "A summary you can review",
      },
      {
        href: "/clinic/team",
        title: "Team",
        detail: "People who can open this clinic",
      },
      {
        href: "/clinic/usage",
        title: "Storage",
        detail: "How much photograph space is in use",
      },
    ],
  },
] as const;

export function ClinicSectionNav() {
  return (
    <nav aria-label="Clinic settings sections" className="flex flex-col gap-6">
      {GROUPS.map((group) => (
        <section key={group.id} aria-labelledby={`clinic-nav-${group.id}`} className="flex flex-col gap-2">
          <h2 id={`clinic-nav-${group.id}`} className="text-base font-medium text-muted-foreground">
            {group.title}
          </h2>
          <ul className="flex flex-col gap-2">
            {group.items.map((item) => {
              const className =
                "flex min-h-14 items-center gap-3 rounded-xl bg-card px-4 py-3 text-base ring-1 ring-foreground/10 transition-colors hover:bg-secondary active:bg-secondary";
              const body = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{item.title}</span>
                    <span className="mt-0.5 block text-base leading-6 text-muted-foreground">
                      {item.detail}
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
                </>
              );

              return (
                <li key={item.href}>
                  {item.href.startsWith("#") ? (
                    <a href={item.href} className={className}>
                      {body}
                    </a>
                  ) : (
                    <Link href={item.href} className={className}>
                      {body}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}
