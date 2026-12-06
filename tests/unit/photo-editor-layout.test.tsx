import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverStub);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/features/editor/actions", () => ({
  finalizeDerivativeAction: vi.fn(),
  prepareDerivativeAction: vi.fn(),
  saveRevisionAction: vi.fn(),
}));

vi.mock("@/features/photo-intelligence/actions", () => ({
  recordSuggestionAction: vi.fn(),
}));

import { PhotoEditor } from "@/features/editor/photo-editor";

afterEach(cleanup);

function renderEditor() {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  render(
    <PhotoEditor
      photoId="11111111-1111-4111-8111-111111111111"
      angleName="Right profile"
      signedUrl="/portrait.png"
      backHref="/patients"
      initialEdit={null}
      initialRevisionId={null}
      face={null}
      segmentationAvailable={false}
    />,
  );
}

describe("mobile photo editor", () => {
  it("keeps the photograph clear until a tool or photograph options is opened", () => {
    renderEditor();

    expect(screen.getByRole("img", { name: "Right profile" })).toBeTruthy();
    const options = screen.getAllByRole("button", { name: "Photograph options" });
    expect(options.length).toBeGreaterThan(0);
    expect(screen.getByText("Zoom: 1").closest(".overflow-y-auto")?.className).toContain("hidden");

    fireEvent.click(options[0]);
    expect(screen.getByText("Zoom: 1").closest(".overflow-y-auto")?.className).not.toContain("hidden");
    expect(screen.getByRole("button", { name: "Close options" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Crop" }));
    expect(screen.queryByText("Zoom: 1")).toBeNull();
    expect(screen.getByText(/Drag the frame on the photograph/)).toBeTruthy();
  });
});
