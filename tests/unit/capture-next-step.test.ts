import { describe, expect, it } from "vitest";
import { referenceForCapture, savedVisitStep, treatmentCaptureNext } from "@/features/capture/next-step";

const treatmentId = "treatment-1";

describe("treatment capture next step", () => {
  it("offers follow-up after an unguided baseline photograph is saved", () => {
    const next = treatmentCaptureNext({
      treatmentId,
      sessions: [
        { id: "baseline-draft", sessionType: "baseline", status: "draft", protocolId: null },
      ],
      savedCounts: { "baseline-draft": 1 },
    });
    expect(next.kind).toBe("open-follow-up");
    if (next.kind === "open-follow-up") {
      expect(next.label).toBe("Take follow-up photographs");
      expect(next.treatmentId).toBe(treatmentId);
    }
  });

  it("keeps a guided baseline open until that visit is finished", () => {
    const next = treatmentCaptureNext({
      treatmentId,
      sessions: [
        { id: "baseline-draft", sessionType: "baseline", status: "draft", protocolId: "protocol-1" },
      ],
      savedCounts: { "baseline-draft": 1 },
    });
    expect(next).toMatchObject({
      kind: "continue-baseline",
      label: "Continue the baseline",
      href: "/capture/baseline-draft",
    });
  });

  it("starts a follow-up after the baseline visit is finished", () => {
    const next = treatmentCaptureNext({
      treatmentId,
      sessions: [
        { id: "baseline-done", sessionType: "baseline", status: "completed", protocolId: null },
      ],
      savedCounts: { "baseline-done": 1 },
    });
    expect(next).toMatchObject({
      kind: "start-follow-up",
      href: "/capture?treatment=treatment-1",
    });
  });
});

describe("saved photograph next step", () => {
  it("tells an unguided baseline to finish, then follow up from the treatment", () => {
    expect(savedVisitStep({ sessionType: "baseline", unguided: true, remainingAngles: 0 })).toMatchObject({
      primary: "finish",
      primaryLabel: "Finish baseline",
      secondaryLabel: "Add another photograph",
    });
  });

  it("matches a guided follow-up to the newest baseline of that angle", () => {
    const match = referenceForCapture({
      unguided: false,
      angleId: "front",
      savedCount: 0,
      references: [
        { angleId: "front", capturedAt: "2026-02-01T00:00:00Z", id: "newer" },
        { angleId: "front", capturedAt: "2026-01-01T00:00:00Z", id: "older" },
        { angleId: "left", capturedAt: "2026-03-01T00:00:00Z", id: "other" },
      ],
    });
    expect(match?.id).toBe("newer");
  });

  it("matches an unguided follow-up to the baseline photograph in the same order", () => {
    const references = [
      { angleId: null, capturedAt: "2026-02-01T00:00:00Z", id: "second" },
      { angleId: null, capturedAt: "2026-01-01T00:00:00Z", id: "first" },
    ];
    expect(referenceForCapture({ unguided: true, angleId: null, savedCount: 0, references })?.id).toBe("first");
    expect(referenceForCapture({ unguided: true, angleId: null, savedCount: 1, references })?.id).toBe("second");
    expect(referenceForCapture({ unguided: true, angleId: null, savedCount: 4, references })?.id).toBe("second");
  });

  it("sends a guided baseline to the next angle of the same visit", () => {
    expect(savedVisitStep({ sessionType: "baseline", unguided: false, remainingAngles: 2 })).toMatchObject({
      primary: "next-angle",
      primaryLabel: "Photograph the next angle",
    });
  });
});
