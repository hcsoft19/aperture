import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BottomNav } from "@/components/layout/bottom-nav";

vi.mock("next/navigation", () => ({
  usePathname: () => "/patients/chart",
}));

describe("BottomNav", () => {
  it("marks the current workspace section and keeps every destination tappable", () => {
    render(<BottomNav kind="staff" />);

    const nav = screen.getByRole("navigation", { name: "Workspace" });
    expect(nav.className).toContain("lg:hidden");

    const patients = screen.getByRole("link", { name: "Patients" });
    expect(patients).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Capture" })).not.toHaveAttribute("aria-current");
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });
});
