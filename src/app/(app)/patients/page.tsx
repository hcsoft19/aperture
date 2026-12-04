import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { RecordLink } from "@/components/layout/record-link";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { staffChartContext } from "@/features/patients/access";
import { ChartMessage } from "@/features/patients/chart-message";
import { listPatients } from "@/features/patients/queries";
import {
  newTreatmentFromTemplateHref,
  templateQueryId,
} from "@/features/treatment-templates/model";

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
      <form action="/patients" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-2">
          <Label className="text-base" htmlFor="patient-search">
            Search by name
          </Label>
          <Input
            id="patient-search"
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="First or last name"
            defaultValue={query}
          />
          {templateId ? <input type="hidden" name="template" value={templateId} /> : null}
        </div>
        <ButtonSubmit />
      </form>
      {patients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/40 px-5 py-10 text-center">
          <p className="text-base leading-7 text-muted-foreground">
            {query.trim() ? "No charts match that search." : "No charts yet. A chart stays inside this clinic."}
          </p>
          {query.trim() ? null : (
            <Link href="/patients/new" className={buttonVariants({ size: "lg", className: "mt-4" })}>
              New chart
            </Link>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {patients.map((patient) => {
            const detail = [
              templateId ? "Start a new treatment" : null,
              patient.contactEmail,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={patient.id}>
                <RecordLink
                  href={
                    templateId
                      ? newTreatmentFromTemplateHref(patient.id, templateId)
                      : `/patients/${patient.id}`
                  }
                  title={`${patient.firstName} ${patient.lastName}`}
                  detail={detail || null}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function ButtonSubmit() {
  return (
    <button
      type="submit"
      className={buttonVariants({ size: "lg", variant: "outline", className: "w-full sm:w-auto" })}
    >
      Search
    </button>
  );
}
