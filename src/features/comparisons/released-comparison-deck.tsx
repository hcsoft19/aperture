"use client";

import { ReleasedComparisonView } from "@/features/portal/released-comparison";
import type { ReleasedComparison } from "@/features/portal/queries";
import { ComparisonCycleControls, useComparisonCycle } from "@/features/comparisons/cycle-controls";

export function ReleasedComparisonDeck({
  cards,
}: {
  cards: { id: string; frames: ReleasedComparison[] }[];
}) {
  return (
    <div className="flex flex-col gap-4">
      {cards.map((card) => (
        <ReleasedComparisonCard key={card.id} frames={card.frames} />
      ))}
    </div>
  );
}

function ReleasedComparisonCard({ frames }: { frames: ReleasedComparison[] }) {
  const cycle = useComparisonCycle(frames.length);
  const frame = frames[cycle.index] ?? frames[0];
  if (!frame) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      {frames.length > 1 ? (
        <ComparisonCycleControls
          length={frames.length}
          index={cycle.index}
          playing={cycle.playing}
          onPrevious={() => cycle.setIndex((cycle.index - 1 + frames.length) % frames.length)}
          onNext={() => cycle.setIndex((cycle.index + 1) % frames.length)}
          onToggle={() => cycle.setPlaying((current) => !current)}
        />
      ) : null}
      <ReleasedComparisonView comparison={frame} />
    </div>
  );
}
