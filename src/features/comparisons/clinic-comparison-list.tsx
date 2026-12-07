"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { saveComparisonOrderAction } from "@/features/comparisons/actions";
import {
  ComparisonCycleControls,
  ComparisonOrderControls,
  comparisonPlaybackStorageKey,
  useComparisonCycle,
} from "@/features/comparisons/cycle-controls";
import { ShareButton } from "@/features/sharing/share-controls";

export type ClinicComparisonFrame = {
  id: string;
  angleName: string;
  beforeId: string;
  afterId: string;
  aligned: boolean;
  shared: boolean;
};

export function ClinicComparisonList({
  treatmentId,
  cards,
}: {
  treatmentId: string;
  cards: { id: string; grouped: boolean; frames: ClinicComparisonFrame[] }[];
}) {
  if (cards.length === 0) {
    return null;
  }

  return (
    <ul className="mt-3 flex flex-col gap-3">
      {cards.map((card) => (
        <li key={card.id}>
          <ClinicComparisonCard treatmentId={treatmentId} grouped={card.grouped} frames={card.frames} />
        </li>
      ))}
    </ul>
  );
}

function ClinicComparisonCard({
  treatmentId,
  grouped,
  frames,
}: {
  treatmentId: string;
  grouped: boolean;
  frames: ClinicComparisonFrame[];
}) {
  const [order, setOrder] = useState(frames);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const cycle = useComparisonCycle(order.length, comparisonPlaybackStorageKey(treatmentId));
  const frame = order[cycle.index] ?? order[0];
  if (!frame) {
    return null;
  }

  async function move(index: number, direction: -1 | 1) {
    const next = index + direction;
    if (next < 0 || next >= order.length) {
      return;
    }
    const reordered = [...order];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(next, 0, moved);
    const currentId = order[cycle.index]?.id;
    setOrder(reordered);
    if (currentId) {
      const nextIndex = reordered.findIndex((item) => item.id === currentId);
      if (nextIndex >= 0) {
        cycle.setIndex(nextIndex);
      }
    }
    setPending(true);
    const result = await saveComparisonOrderAction({
      treatmentId,
      comparisonIds: reordered.map((item) => item.id),
    });
    setMessage(result.message);
    setPending(false);
    if (!result.ok) {
      setOrder(order);
    }
  }

  return (
    <article className="flex flex-col gap-3 rounded-xl bg-card px-4 py-3 ring-1 ring-foreground/10">
      <Link
        href={`/results/${frame.id}`}
        className="inline-flex min-h-11 items-center text-base font-medium text-primary underline underline-offset-4"
      >
        {grouped ? `${frame.angleName} · Open this comparison` : `${frame.angleName} · Open comparison`}
      </Link>
      <div className="grid grid-cols-2 gap-3">
        {[
          { id: frame.beforeId, label: "Before" },
          { id: frame.afterId, label: "After" },
        ].map((photo) => (
          <Link key={photo.id} href={`/results/${frame.id}`}>
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted">
              <Image
                src={`/api/clinic-photos/${photo.id}`}
                alt={`${photo.label}: ${frame.angleName}`}
                fill
                unoptimized
                sizes="300px"
                className="object-contain"
              />
            </div>
            <span className="mt-2 block text-base">{photo.label}</span>
          </Link>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {frame.aligned ? "Aligned" : "Not aligned"} · {frame.shared ? "Shared" : "Not shared"}
      </p>
      <ComparisonCycleControls
        length={order.length}
        index={cycle.index}
        playing={cycle.playing}
        onPrevious={() => cycle.setIndex((cycle.index - 1 + order.length) % order.length)}
        onNext={() => cycle.setIndex((cycle.index + 1) % order.length)}
        onToggle={() => cycle.setPlaying((current) => !current)}
      />
      {grouped ? (
        <ComparisonOrderControls frames={order} pending={pending} onMove={(index, direction) => void move(index, direction)} />
      ) : null}
      {pending ? (
        <p className="text-base text-muted-foreground" role="status">
          Saving order…
        </p>
      ) : null}
      {message ? (
        <p className="text-base text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
      <ShareButton comparisonId={frame.id} shared={frame.shared} />
    </article>
  );
}
