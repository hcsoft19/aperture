import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { BackLink } from "@/components/layout/back-link";
import { getWorkspace } from "@/features/access/workspace";
import { CatalogAdmin } from "@/features/catalog/catalog-admin";
import { getAllCatalogOptions } from "@/features/catalog/queries";
import { ChartMessage } from "@/features/patients/chart-message";

export const metadata: Metadata = {
  title: "Treatment lists",
  robots: { index: false, follow: false },
};

export default function ClinicCatalogPage() {
  return (
    <Suspense fallback={<p className="text-base text-muted-foreground">Loading treatment lists…</p>}>
      <ClinicCatalogContent />
    </Suspense>
  );
}

async function ClinicCatalogContent() {
  const workspace = await getWorkspace();
  if (!workspace) {
    redirect("/login");
  }
  if (workspace.kind !== "staff" || !workspace.activeMembership) {
    return (
      <ChartMessage
        title="Treatment lists"
        message="Treatment lists are limited to clinic staff."
      />
    );
  }

  const groups = await getAllCatalogOptions(true);
  const canManage = workspace.activeMembership.role === "clinic_admin";

  return (
    <div className="space-y-9">
      <header>
        <BackLink href="/clinic">Clinic</BackLink>
        <p className="eyebrow mt-4 mb-3 text-primary">Clinic library</p>
        <h1 className="editorial-title text-3xl sm:text-5xl">Treatment lists</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
          Add, rename, or remove the choices for treatment, category, procedure,
          product, and body area. A removed value stays on treatments that already
          use it and disappears from new ones.
        </p>
        {canManage ? null : (
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
            You can add a value. A clinic administrator can rename or remove one.
          </p>
        )}
      </header>
      <CatalogAdmin groups={groups} canManage={canManage} />
    </div>
  );
}
