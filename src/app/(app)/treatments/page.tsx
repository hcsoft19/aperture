import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { RecordLink } from "@/components/layout/record-link";
import { getWorkspace } from "@/features/access/workspace";
import { listPatientRecords } from "@/features/portal/queries";

export const metadata: Metadata = {
  title: "Treatments",
};

export default function TreatmentsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading treatments…</p>}>
      <TreatmentsContent />
    </Suspense>
  );
}

async function TreatmentsContent() {
  const workspace = await getWorkspace();

  if (!workspace) {
    redirect("/login");
  }

  if (workspace.kind !== "patient") {
    return (
      <section className="max-w-prose">
        <h1 className="text-2xl font-semibold tracking-tight">Treatments</h1>
        <p className="mt-3 text-base leading-7 text-muted-foreground">
          Released photographs are opened from a patient account.
        </p>
      </section>
    );
  }

  const records = await listPatientRecords(workspace.patientLinks.map((link) => link.patientId));

  return (
    <section className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Your treatments</h1>
      <p className="text-base leading-7 text-muted-foreground">
        Only sessions, comparisons, and edited photographs a clinic has released appear here.
      </p>
      {records.length === 0 ? (
        <p className="text-base text-muted-foreground">Nothing has been released yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {records.map((record) => (
            <li key={record.treatmentId}>
              <RecordLink
                href={`/treatments/${record.treatmentId}`}
                title={record.treatmentName}
                detail={`${record.clinicName} · ${record.patientName} · ${releasedCounts(record)}`}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function releasedCounts(record: {
  releasedSessions: number;
  sharedComparisons: number;
  releasedEdits: number;
}) {
  return [
    record.releasedSessions > 0 ? `${record.releasedSessions} released` : null,
    record.sharedComparisons > 0 ? `${record.sharedComparisons} shared` : null,
    record.releasedEdits > 0 ? `${record.releasedEdits} edited` : null,
  ]
    .filter((count) => count !== null)
    .join(" · ");
}
