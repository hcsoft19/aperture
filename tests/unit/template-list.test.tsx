import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TreatmentTemplateList } from "@/features/treatment-templates/template-list";
import type { TreatmentTemplate } from "@/features/treatment-templates/model";

vi.mock("@/features/treatment-templates/actions", () => ({
  archiveTreatmentTemplateAction: vi.fn(),
}));

const template: TreatmentTemplate = {
  id: "10000000-0000-4000-8000-000000000010",
  organizationId: "33333333-3333-4333-8333-333333333333",
  name: "Lip filler",
  category: "Injectables",
  bodyArea: "Lips",
  protocolCode: "FACE_STANDARD",
  followUpDays: 14,
  archivedAt: null,
};

afterEach(cleanup);

describe("treatment template list", () => {
  it("offers edit and archive to a clinic administrator", () => {
    render(<TreatmentTemplateList templates={[template]} canArchive />);

    expect(screen.getByRole("link", { name: "Edit Lip filler" })).toHaveAttribute(
      "href",
      "/clinic/templates/10000000-0000-4000-8000-000000000010",
    );
    expect(screen.getByRole("button", { name: "Archive Lip filler" })).toBeVisible();
  });

  it("hides edit and archive from other clinic staff", () => {
    render(<TreatmentTemplateList templates={[template]} canArchive={false} />);

    expect(screen.queryByRole("link", { name: "Edit Lip filler" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive Lip filler" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start a treatment from Lip filler" })).toBeVisible();
  });
});
