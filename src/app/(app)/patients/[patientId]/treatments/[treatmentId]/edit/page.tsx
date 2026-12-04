import type { Metadata } from "next";
import { Suspense } from "react";

import { BackLink } from "@/components/layout/back-link";
import { getAllCatalogOptions } from "@/features/catalog/queries";
import { listGuidelineChoices } from "@/features/guidelines/queries";
import { staffChartContext } from "@/features/patients/access";
import { ChartMessage } from "@/features/patients/chart-message";
import { getPatient, getTreatment } from "@/features/patients/queries";
import { TreatmentForm } from "@/features/patients/treatment-form";
import { isUuid } from "@/lib/ids";

export const metadata: Metadata = {
  title: "Edit treatment",
};

type EditTreatmentPageProps = {
  params: Promise<{ patientId: string; treatmentId: string }>;
};

export default function EditTreatmentPage({ params }: EditTreatmentPageProps) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading treatment…</p>}>
      <EditTreatmentContent params={params} />
    </Suspense>
  );
}

async function EditTreatmentContent({ params }: EditTreatmentPageProps) {
  const access = await staffChartContext();

  if (!access.ok) {
    return <ChartMessage title="Edit treatment" message={access.message} />;
  }

  const { patientId, treatmentId } = await params;

  if (!isUuid(patientId) || !isUuid(treatmentId)) {
    return <ChartMessage title="Edit treatment" message="This treatment is not available." />;
  }

  const [patient, catalogOptions, guidelines] = await Promise.all([
    getPatient(access.organizationId, patientId),
    getAllCatalogOptions(),
    listGuidelineChoices(access.organizationId),
  ]);
  const treatment = patient
    ? await getTreatment(access.organizationId, patientId, treatmentId)
    : null;

  if (!patient || !treatment) {
    return <ChartMessage title="Edit treatment" message="This treatment is not available." />;
  }

  return (
    <section className="flex flex-col gap-6">
      <div>
        <BackLink href={`/patients/${patient.id}/treatments/${treatment.id}`}>
          {treatment.name}
        </BackLink>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Edit treatment</h1>
      </div>
      <TreatmentForm
        patientId={patient.id}
        treatmentId={treatment.id}
        defaultValues={{
          name: treatment.name,
          category: treatment.category,
          procedureType: treatment.procedureType,
          productName: treatment.productName,
          protocolCode: treatment.protocolCode,
          bodyArea: treatment.bodyArea,
          description: treatment.description ?? "",
          startDate: treatment.startDate ?? "",
          status: treatment.status,
        }}
        catalogOptions={catalogOptions}
        guidelines={guidelines}
        submitLabel="Save treatment"
        pendingLabel="Saving…"
      />
    </section>
  );
}
