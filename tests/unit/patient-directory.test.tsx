import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { filterDirectoryPatients } from "@/features/patients/directory";
import { PatientDirectory } from "@/features/patients/patient-directory";

const patients = [
  { id: "1", firstName: "Ada", lastName: "Lovelace", contactEmail: "ada@example.com" },
  { id: "2", firstName: "Grace", lastName: "Hopper", contactEmail: null },
];

afterEach(cleanup);

describe("patient directory", () => {
  it("matches a first name, last name, or email", () => {
    expect(filterDirectoryPatients(patients, "hop").map((patient) => patient.id)).toEqual(["2"]);
    expect(filterDirectoryPatients(patients, "ADA@").map((patient) => patient.id)).toEqual(["1"]);
    expect(filterDirectoryPatients(patients, "  ").map((patient) => patient.id)).toEqual(["1", "2"]);
  });

  it("narrows the loaded charts while typing and keeps a clinic-wide search", async () => {
    const user = userEvent.setup();
    render(<PatientDirectory patients={patients} query="" templateId={null} />);

    expect(screen.getByRole("link", { name: /Ada Lovelace/ })).toHaveAttribute("href", "/patients/1");
    await user.type(screen.getByRole("searchbox", { name: "Search by name" }), "Grace");
    expect(screen.queryByRole("link", { name: /Ada Lovelace/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Grace Hopper/ })).toBeVisible();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
  });

  it("offers a way back to the full list after a clinic search", () => {
    render(<PatientDirectory patients={patients} query="Ada" templateId="template-1" />);
    expect(screen.getByRole("link", { name: "Clear search" })).toHaveAttribute(
      "href",
      "/patients?template=template-1",
    );
    expect(screen.getByRole("link", { name: /Ada Lovelace/ })).toHaveAttribute(
      "href",
      "/patients/1/treatments/new?template=template-1",
    );
  });
});
