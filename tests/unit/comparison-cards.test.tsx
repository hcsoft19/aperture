import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ClinicComparisonList } from "@/features/comparisons/clinic-comparison-list";
import { groupComparisons, type ComparisonMember } from "@/features/comparisons/group";

vi.mock("@/features/comparisons/actions", () => ({
  saveComparisonOrderAction: vi.fn().mockResolvedValue({ ok: true, message: "Comparison order saved." }),
}));

vi.mock("@/features/sharing/share-controls", () => ({
  ShareButton: () => null,
}));

const beforeSession = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const afterSession = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function member(overrides: Partial<ComparisonMember> & Pick<ComparisonMember, "id" | "takenAt">): ComparisonMember {
  return {
    beforeSessionId: beforeSession,
    afterSessionId: afterSession,
    cardOrder: null,
    equalAngles: false,
    ...overrides,
  };
}

describe("comparison cards", () => {
  it("keeps one card per comparison when the sessions have different photograph counts", () => {
    const counts = new Map([
      [beforeSession, 3],
      [afterSession, 2],
    ]);
    const cards = groupComparisons(
      [
        member({ id: "10000000-0000-4000-8000-000000000001", takenAt: "2026-12-01T10:00:00.000Z" }),
        member({ id: "10000000-0000-4000-8000-000000000002", takenAt: "2026-12-01T10:01:00.000Z" }),
      ],
      counts,
    );

    expect(cards).toHaveLength(2);
    expect(cards.every((card) => card.grouped === false)).toBe(true);
  });

  it("groups an equal set in the order the photographs were taken", () => {
    const counts = new Map([
      [beforeSession, 2],
      [afterSession, 2],
    ]);
    const later = member({ id: "10000000-0000-4000-8000-000000000002", takenAt: "2026-12-01T10:05:00.000Z" });
    const earlier = member({ id: "10000000-0000-4000-8000-000000000001", takenAt: "2026-12-01T10:00:00.000Z" });
    const cards = groupComparisons([later, earlier], counts);

    expect(cards).toHaveLength(1);
    expect(cards[0]?.grouped).toBe(true);
    expect(cards[0]?.id).toBe(earlier.id);
    expect(cards[0]?.items.map((item) => item.id)).toEqual([earlier.id, later.id]);
  });

  it("uses a complete clinic order and keeps the earliest photograph as the card id", () => {
    const counts = new Map([
      [beforeSession, 2],
      [afterSession, 2],
    ]);
    const firstTaken = member({
      id: "10000000-0000-4000-8000-000000000001",
      takenAt: "2026-12-01T10:00:00.000Z",
      cardOrder: 1,
    });
    const secondTaken = member({
      id: "10000000-0000-4000-8000-000000000002",
      takenAt: "2026-12-01T10:05:00.000Z",
      cardOrder: 0,
    });
    const cards = groupComparisons([firstTaken, secondTaken], counts);

    expect(cards[0]?.id).toBe(firstTaken.id);
    expect(cards[0]?.items.map((item) => item.id)).toEqual([secondTaken.id, firstTaken.id]);
  });

  it("ignores a partial clinic order", () => {
    const counts = new Map([
      [beforeSession, 2],
      [afterSession, 2],
    ]);
    const cards = groupComparisons(
      [
        member({ id: "10000000-0000-4000-8000-000000000002", takenAt: "2026-12-01T10:05:00.000Z", cardOrder: 0 }),
        member({ id: "10000000-0000-4000-8000-000000000001", takenAt: "2026-12-01T10:00:00.000Z", cardOrder: null }),
      ],
      counts,
    );

    expect(cards[0]?.items.map((item) => item.id)).toEqual([
      "10000000-0000-4000-8000-000000000001",
      "10000000-0000-4000-8000-000000000002",
    ]);
  });

  it("groups a released set from the equal-angles mark when photograph counts are hidden", () => {
    const cards = groupComparisons(
      [
        member({ id: "10000000-0000-4000-8000-000000000002", takenAt: "2026-12-01T10:05:00.000Z", equalAngles: true }),
        member({ id: "10000000-0000-4000-8000-000000000001", takenAt: "2026-12-01T10:00:00.000Z", equalAngles: true }),
      ],
      null,
    );

    expect(cards).toHaveLength(1);
    expect(cards[0]?.grouped).toBe(true);
  });

  it("does not group from the mark when the clinic can see unequal counts", () => {
    const cards = groupComparisons(
      [
        member({ id: "10000000-0000-4000-8000-000000000001", takenAt: "2026-12-01T10:00:00.000Z", equalAngles: true }),
        member({ id: "10000000-0000-4000-8000-000000000002", takenAt: "2026-12-01T10:05:00.000Z", equalAngles: true }),
      ],
      new Map([
        [beforeSession, 4],
        [afterSession, 2],
      ]),
    );

    expect(cards.every((card) => card.grouped === false)).toBe(true);
  });
});

const frames = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    angleName: "Front",
    beforeId: "20000000-0000-4000-8000-000000000001",
    afterId: "20000000-0000-4000-8000-000000000002",
    aligned: false,
    shared: false,
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    angleName: "Left",
    beforeId: "20000000-0000-4000-8000-000000000003",
    afterId: "20000000-0000-4000-8000-000000000004",
    aligned: true,
    shared: false,
  },
];

afterEach(cleanup);

describe("grouped comparison card", () => {
  it("starts on the first comparison and does not play until asked", () => {
    render(
      <ClinicComparisonList
        treatmentId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
        cards={[{ id: frames[0].id, grouped: true, frames }]}
      />,
    );

    expect(screen.getByText("Comparison 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play comparisons" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("link", { name: "Front · Open this comparison" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next comparison" }));

    expect(screen.getByText("Comparison 2 of 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Left · Open this comparison" })).toBeInTheDocument();
  });
});
