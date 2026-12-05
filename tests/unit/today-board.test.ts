import { describe, expect, it } from "vitest";

import { buildTodayBoard } from "@/features/work-queue/today";
import type { QueueItem } from "@/features/work-queue/queue";

function item(kind: QueueItem["kind"], id: string, label: string): QueueItem {
  return { id: `${kind}:${id}`, kind, label, href: `/${kind}/${id}` };
}

describe("today board", () => {
  it("puts unfinished drafts ahead of due follow-ups and missing consent", () => {
    const board = buildTodayBoard({
      items: [
        item("incomplete", "a", "Continue the baseline draft for Ada, Lip"),
        item("incomplete", "b", "Continue the follow-up draft for Bea, Nose"),
        item("consent", "c", "Record photography consent for Cam"),
        item("recent", "d", "Open the completed baseline for Dee, Chin"),
      ],
      reminders: [
        {
          id: "r1",
          patientName: "Eve",
          treatmentName: "Cheek",
          dueOn: "2026-12-05",
        },
      ],
    });

    expect(board.drafts).toBe(2);
    expect(board.consent).toBe(1);
    expect(board.due).toBe(1);
    expect(board.clear).toBe(false);
    expect(board.actions.map((action) => action.label)).toEqual([
      "Continue the baseline draft for Ada, Lip",
      "Continue the follow-up draft for Bea, Nose",
      "Follow-up due 5 Dec 2026 for Eve, Cheek",
    ]);
    expect(board.actions[2]?.href).toBe("/clinic/reminders");
  });

  it("says the day is clear only when the queue and reminders both loaded empty", () => {
    expect(
      buildTodayBoard({ items: [], reminders: [] }).clear,
    ).toBe(true);
    expect(
      buildTodayBoard({ items: [], reminders: null }).clear,
    ).toBe(false);
    expect(
      buildTodayBoard({ items: null, reminders: [] }).note,
    ).toBe("The work queue could not be loaded.");
  });
});
