import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ClinicComparisonList } from "@/features/comparisons/clinic-comparison-list";
import {
  HomeComparisonControls,
  comparisonPlaybackStorageKey,
  useComparisonCycle,
} from "@/features/comparisons/cycle-controls";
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
  it("groups saved pairs when the sessions have extra photographs", () => {
    const counts = new Map([
      [beforeSession, 3],
      [afterSession, 2],
    ]);
    const cards = groupComparisons(
      [
        member({ id: "10000000-0000-4000-8000-000000000002", takenAt: "2026-12-01T10:01:00.000Z" }),
        member({ id: "10000000-0000-4000-8000-000000000001", takenAt: "2026-12-01T10:00:00.000Z" }),
      ],
      counts,
    );

    expect(cards).toHaveLength(1);
    expect(cards[0]?.grouped).toBe(true);
    expect(cards[0]?.items.map((item) => item.id)).toEqual([
      "10000000-0000-4000-8000-000000000001",
      "10000000-0000-4000-8000-000000000002",
    ]);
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

  it("groups a treatment that has no angles", () => {
    const treatmentId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
    const otherSession = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const cards = groupComparisons(
      [
        member({
          id: "10000000-0000-4000-8000-000000000002",
          takenAt: "2026-12-01T10:05:00.000Z",
          treatmentId,
          afterSessionId: otherSession,
        }),
        member({
          id: "10000000-0000-4000-8000-000000000001",
          takenAt: "2026-12-01T10:00:00.000Z",
          treatmentId,
        }),
      ],
      new Map([
        [beforeSession, 2],
        [afterSession, 1],
        [otherSession, 1],
      ]),
    );

    expect(cards).toHaveLength(1);
    expect(cards[0]?.grouped).toBe(true);
    expect(cards[0]?.items.map((item) => item.id)).toEqual([
      "10000000-0000-4000-8000-000000000001",
      "10000000-0000-4000-8000-000000000002",
    ]);
  });

  it("keeps one pair on its own card", () => {
    const cards = groupComparisons(
      [member({ id: "10000000-0000-4000-8000-000000000001", takenAt: "2026-12-01T10:00:00.000Z", treatmentId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" })],
      null,
    );

    expect(cards).toHaveLength(1);
    expect(cards[0]?.grouped).toBe(false);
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

  it("keeps playback off until a second pair joins the treatment", () => {
    render(
      <ClinicComparisonList
        treatmentId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
        cards={[{ id: frames[0].id, grouped: false, frames: [{ ...frames[0], angleName: "Photograph" }] }]}
      />,
    );

    expect(screen.getByRole("button", { name: "Play comparisons" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous comparison" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next comparison" })).toBeDisabled();
    expect(screen.queryByRole("heading", { name: "Photograph order" })).not.toBeInTheDocument();
    expect(screen.getByText(/Another pair joins this card/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Before: Photograph" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "After: Photograph" })).toBeInTheDocument();
  });

  it("shows play and order for photographs that have no angle", () => {
    render(
      <ClinicComparisonList
        treatmentId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
        cards={[
          {
            id: frames[0].id,
            grouped: true,
            frames: frames.map((frame) => ({ ...frame, angleName: "Photograph" })),
          },
        ]}
      />,
    );

    expect(screen.getByRole("button", { name: "Play comparisons" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("heading", { name: "Photograph order" })).toBeInTheDocument();
    expect(screen.getByText("1. Photograph")).toBeInTheDocument();
    expect(screen.getByText("2. Photograph")).toBeInTheDocument();
  });
});

function HomeCard({ storageKey }: { storageKey: string }) {
  const cycle = useComparisonCycle(2, storageKey);
  return (
    <HomeComparisonControls
      length={2}
      index={cycle.index}
      playing={cycle.playing}
      onPrevious={() => cycle.setIndex((cycle.index - 1 + 2) % 2)}
      onNext={() => cycle.setIndex((cycle.index + 1) % 2)}
      onToggle={() => cycle.setPlaying((current) => !current)}
    />
  );
}

describe("home comparison playback", () => {
  const storageKey = comparisonPlaybackStorageKey("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");

  afterEach(() => {
    window.localStorage.removeItem(storageKey);
  });

  it("shows arrow buttons while playback is off and hides them while it plays", () => {
    render(<HomeCard storageKey={storageKey} />);

    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    expect(screen.queryByRole("heading", { name: "Photograph order" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play comparisons" }));

    expect(screen.getByRole("button", { name: "Stop comparison playback" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "Previous" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
  });

  it("keeps playback on when the home card is opened again", () => {
    const first = render(<HomeCard storageKey={storageKey} />);
    fireEvent.click(screen.getByRole("button", { name: "Play comparisons" }));
    first.unmount();

    render(<HomeCard storageKey={storageKey} />);

    expect(screen.getByRole("button", { name: "Stop comparison playback" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "Previous" })).not.toBeInTheDocument();
  });

  it("keeps the home card playing after playback is turned on from the treatment", () => {
    render(
      <ClinicComparisonList
        treatmentId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
        cards={[{ id: frames[0].id, grouped: true, frames }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Play comparisons" }));
    cleanup();

    render(<HomeCard storageKey={storageKey} />);

    expect(screen.getByRole("button", { name: "Stop comparison playback" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("heading", { name: "Photograph order" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Previous" })).not.toBeInTheDocument();
  });
});
