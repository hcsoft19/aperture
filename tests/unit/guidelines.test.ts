import { describe, expect, it } from "vitest";

import {
  guidelineDraftSchema,
  guidelineLabel,
  isAssignableProtocolCode,
} from "@/features/guidelines/model";

describe("clinic guidelines", () => {
  it("names the shared series and an empty choice", () => {
    expect(guidelineLabel("")).toBe("No guideline");
    expect(guidelineLabel(null)).toBe("No guideline");
    expect(guidelineLabel("FACE_STANDARD")).toBe("Standard facial views");
    expect(guidelineLabel("clinic_" + "a".repeat(32), [{ code: "clinic_" + "a".repeat(32), name: "Smile pair" }])).toBe("Smile pair");
  });

  it("accepts shared codes and clinic codes, and rejects a forged code", () => {
    expect(isAssignableProtocolCode("DENTAL_STANDARD")).toBe(true);
    expect(isAssignableProtocolCode("clinic_" + "ab".repeat(16))).toBe(true);
    expect(isAssignableProtocolCode("FORGED")).toBe(false);
    expect(isAssignableProtocolCode("")).toBe(false);
  });

  it("requires a name and at least one photograph", () => {
    expect(guidelineDraftSchema.safeParse({ name: " ", steps: [] }).success).toBe(false);
    expect(
      guidelineDraftSchema.safeParse({
        name: "Front smile",
        steps: [{ name: "Smile before", instructions: "", required: true, pose: "front" }],
      }).success,
    ).toBe(true);
  });
});
