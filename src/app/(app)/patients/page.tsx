import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { staffChartContext } from "@/features/patients/access";
import { ChartMessage } from "@/features/patients/chart-message";
import { PatientDirectory } from "@/features/patients/patient-directory";
import { listPatients } from "@/features/patients/queries";
import { templateQueryId } from "@/features/treatment-templates/model";

export const metadata: Metadata = {
  title: "Patients",
};

type PatientsPageProps = {
  searchParams: Promise<{ q?: string | string[]; template?: string | string[] }>;
};

export default function PatientsPage({ searchParams }: PatientsPageProps) {
  return (
    <Suspense fallback={<p className="text-base text-muted-foreground">Loading patients…</p>}>
      <PatientsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PatientsContent({ searchParams }: PatientsPageProps) {
  const access = await staffChartContext();

  if (!access.ok) {
    return <ChartMessage title="Patients" message={access.message} />;
  }

  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  const templateId = templateQueryId(params.template);
  const patients = await listPatients(access.organizationId, query);

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Patients</h1>
          <p className="mt-2 text-base leading-7 text-muted-foreground">{access.clinicName}</p>
          {templateId ? (
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              Choose a patient to start a new treatment from this template. Existing
              treatments stay unchanged.
            </p>
          ) : null}
        </div>
        <Link href="/patients/new" className={buttonVariants({ size: "lg", className: "w-full sm:w-auto" })}>
          New chart
        </Link>
      </div>
      <PatientDirectory patients={patients} query={query} templateId={templateId} />
    </section>
  );
}
