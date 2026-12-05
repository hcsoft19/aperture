import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { RecordLink } from "@/components/layout/record-link";
import { getWorkspace } from "@/features/access/workspace";
import { listDueReminders } from "@/features/follow-ups/queries";
import { ClinicGallery } from "@/features/gallery/gallery";
import {
  getGalleryFacets,
  listClinicResults,
} from "@/features/gallery/queries";
import {
  defaultGalleryFilters,
  emptyGalleryFacets,
  type GalleryPage,
} from "@/features/gallery/models";
import { CreateClinicForm } from "@/features/organizations/create-clinic-form";
import { buildTodayBoard } from "@/features/work-queue/today";
import { TodayPanel } from "@/features/work-queue/today-panel";
import { listWorkQueue } from "@/features/work-queue/queries";

export const metadata: Metadata = {
  title: "Home",
};

export default function WorkspaceHomePage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Loading home…</p>}
    >
      <WorkspaceHome />
    </Suspense>
  );
}

async function WorkspaceHome() {
  const workspace = await getWorkspace();

  if (!workspace) {
    redirect("/login");
  }

  if (workspace.kind === "needs_clinic") {
    return (
      <section className="flex max-w-prose flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create your clinic
          </h1>
          <p className="mt-2 text-base leading-7 text-muted-foreground">
            This account is not part of a clinic yet. The clinic you create is
            separate from every other clinic.
          </p>
        </div>
        <CreateClinicForm />
      </section>
    );
  }

  if (workspace.kind === "patient") {
    return (
      <section className="flex max-w-prose flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Your records</h1>
        <p className="text-base leading-7 text-muted-foreground">
          You can see clinics that have linked this account. Photographs appear
          here only after a professional releases them.
        </p>
        <ul className="flex flex-col gap-3">
          {workspace.patientLinks.map((link) => (
            <li key={link.patientId}>
              <RecordLink
                href="/treatments"
                title={link.organizationName}
                detail={`${link.firstName} ${link.lastName}`}
              />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (!workspace.activeMembership) return null;
  const organizationId = workspace.activeMembership.organizationId;
  let initialPage: GalleryPage = { items: [], nextCursor: null, total: 0 };
  let initialError = "";
  let facets = emptyGalleryFacets;
  const today = new Date().toISOString().slice(0, 10);
  const [gallery, queue, reminders] = await Promise.all([
    loadGallery(organizationId),
    listWorkQueue(organizationId).then(
      (view) => ({ ok: true as const, items: view.items }),
      () => ({ ok: false as const, items: null }),
    ),
    listDueReminders(organizationId, today),
  ]);
  initialPage = gallery.initialPage;
  initialError = gallery.initialError;
  facets = gallery.facets;
  const board = buildTodayBoard({
    items: queue.ok ? queue.items : null,
    reminders: reminders.ok ? reminders.items : null,
  });
  return (
    <div className="flex flex-col gap-10">
      <TodayPanel board={board} />
      <ClinicGallery
        embedded
        clinicName={workspace.activeMembership.organizationName}
        initialPage={initialPage}
        initialError={initialError}
        facets={facets}
      />
    </div>
  );
}

async function loadGallery(organizationId: string) {
  try {
    const [initialPage, facets] = await Promise.all([
      listClinicResults(organizationId, {
        ...defaultGalleryFilters,
        cursor: null,
      }),
      getGalleryFacets(organizationId),
    ]);
    return { initialPage, facets, initialError: "" };
  } catch {
    return {
      initialPage: { items: [], nextCursor: null, total: 0 } satisfies GalleryPage,
      facets: emptyGalleryFacets,
      initialError: "The clinic gallery could not be loaded. Please try again.",
    };
  }
}
