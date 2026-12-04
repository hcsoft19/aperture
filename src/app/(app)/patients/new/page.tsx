import type { Metadata } from "next";
import { Suspense } from "react";

import { BackLink } from "@/components/layout/back-link";
import { staffChartContext } from "@/features/patients/access";
import { ChartMessage } from "@/features/patients/chart-message";
import { PatientForm } from "@/features/patients/patient-form";

export const metadata: Metadata = {
  title: "New chart",
};

const emptyPatient = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  contactEmail: "",
  phone: "",
};

type NewPatientPageProps = {
  searchParams: Promise<{ from?: string | string[] }>;
};

export default function NewPatientPage({ searchParams }: NewPatientPageProps) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading chart…</p>}>
      <NewPatientContent searchParams={searchParams} />
    </Suspense>
  );
}

async function NewPatientContent({ searchParams }: NewPatientPageProps) {
  const access = await staffChartContext();

  if (!access.ok) {
    return <ChartMessage title="New chart" message={access.message} />;
  }

  const params = await searchParams;
  const fromCapture = params.from === "capture";

  return (
    <section className="flex flex-col gap-6">
      <div>
        <BackLink href={fromCapture ? "/capture" : "/patients"}>
          {fromCapture ? "Capture" : "Patients"}
        </BackLink>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">New chart</h1>
        <p className="mt-2 text-base leading-7 text-muted-foreground">
          {fromCapture
            ? `This chart stays inside ${access.clinicName}. The next step adds the treatment for the photographs.`
            : `This chart stays inside ${access.clinicName}.`}
        </p>
      </div>
      <PatientForm
        defaultValues={emptyPatient}
        submitLabel="Save chart"
        pendingLabel="Saving…"
        destination={fromCapture ? "capture" : undefined}
      />
    </section>
  );
}
