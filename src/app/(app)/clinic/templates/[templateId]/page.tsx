import { Suspense } from "react";
import { redirect } from "next/navigation";

import { BackLink } from "@/components/layout/back-link";
import { getWorkspace } from "@/features/access/workspace";
import { listGuidelineChoices } from "@/features/guidelines/queries";
import { ChartMessage } from "@/features/patients/chart-message";
import { getTreatmentTemplateAction } from "@/features/treatment-templates/actions";
import { TreatmentTemplateForm } from "@/features/treatment-templates/template-form";
import { TreatmentTemplateList } from "@/features/treatment-templates/template-list";

export const metadata = {
  title: "Edit treatment template",
  robots: { index: false, follow: false },
};

type EditTemplatePageProps = {
  params: Promise<{ templateId: string }>;
};

export default function EditTreatmentTemplatePage({ params }: EditTemplatePageProps) {
  return (
    <Suspense
      fallback={<p className="text-base text-muted-foreground">Loading template…</p>}
    >
      <EditTreatmentTemplateContent params={params} />
    </Suspense>
  );
}

async function EditTreatmentTemplateContent({ params }: EditTemplatePageProps) {
  const workspace = await getWorkspace();
  if (!workspace) {
    redirect("/login");
  }
  if (workspace.kind !== "staff" || !workspace.activeMembership) {
    return (
      <ChartMessage
        title="Edit template"
        message="Treatment templates are limited to clinic staff."
      />
    );
  }

  const { templateId } = await params;
  const [loaded, guidelines] = await Promise.all([
    getTreatmentTemplateAction(templateId),
    listGuidelineChoices(workspace.activeMembership.organizationId),
  ]);

  if (loaded.status === "error") {
    return <ChartMessage title="Edit template" message={loaded.message} />;
  }
  if (loaded.status === "missing") {
    return (
      <ChartMessage title="Edit template" message="This template is not available." />
    );
  }

  const canEdit = workspace.activeMembership.role === "clinic_admin";

  return (
    <div className="space-y-8">
      <header>
        <BackLink href="/clinic/templates">Treatment templates</BackLink>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">{loaded.template.name}</h1>
        <p className="mt-2 max-w-2xl text-base leading-7 text-muted-foreground">
          {workspace.activeMembership.organizationName}
          {canEdit
            ? ". Changes apply the next time this template starts a treatment."
            : ". A clinic administrator can change this template."}
        </p>
      </header>
      {canEdit ? (
        <TreatmentTemplateForm guidelines={guidelines} template={loaded.template} />
      ) : (
        <TreatmentTemplateList templates={[loaded.template]} canArchive={false} />
      )}
    </div>
  );
}
