import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { BackLink } from "@/components/layout/back-link";
import { getWorkspace } from "@/features/access/workspace";
import { GuidelineLibrary } from "@/features/guidelines/guideline-library";
import { listClinicGuidelines } from "@/features/guidelines/queries";
import { ChartMessage } from "@/features/patients/chart-message";

export const metadata: Metadata = {
  title: "Photography guidelines",
  robots: { index: false, follow: false },
};

export default function ClinicGuidelinesPage() {
  return (
    <Suspense fallback={<p className="text-base text-muted-foreground">Loading guidelines…</p>}>
      <ClinicGuidelinesContent />
    </Suspense>
  );
}

async function ClinicGuidelinesContent() {
  const workspace = await getWorkspace();
  if (!workspace) {
    redirect("/login");
  }
  if (workspace.kind !== "staff" || !workspace.activeMembership) {
    return (
      <ChartMessage
        title="Photography guidelines"
        message="Guidelines are limited to clinic staff."
      />
    );
  }

  const guidelines = await listClinicGuidelines(workspace.activeMembership.organizationId);
  const canManage = workspace.activeMembership.role === "clinic_admin";

  return (
    <div className="space-y-9">
      <header>
        <BackLink href="/clinic">Clinic</BackLink>
        <p className="eyebrow mt-4 mb-3 text-primary">Clinic library</p>
        <h1 className="editorial-title text-3xl sm:text-5xl">Photography guidelines</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
          Create the photographs a treatment should include. A treatment can also use a shared series, or no guideline at all. The built-in facial, dental, and body series stay available.
        </p>
      </header>
      <GuidelineLibrary guidelines={guidelines} canManage={canManage} />
    </div>
  );
}
