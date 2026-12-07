"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore, type SetStateAction } from "react";

import { Button } from "@/components/ui/button";

export const COMPARISON_CYCLE_MS = 4000;

export function comparisonPlaybackStorageKey(id: string) {
  return `aperture.comparison-playback.${id}`;
}

function playbackEventName(storageKey: string) {
  return `aperture-playback:${storageKey}`;
}

function readPlayback(storageKey: string | undefined, length: number) {
  if (!storageKey || length < 2) {
    return false;
  }
  return window.localStorage.getItem(storageKey) === "on";
}

function subscribePlayback(storageKey: string, onStoreChange: () => void) {
  const eventName = playbackEventName(storageKey);
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(eventName, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(eventName, onStoreChange);
  };
}

export function useComparisonCycle(length: number, storageKey?: string) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => (storageKey ? subscribePlayback(storageKey, onStoreChange) : () => {}),
    [storageKey],
  );
  const getSnapshot = useCallback(() => readPlayback(storageKey, length), [storageKey, length]);
  const storedPlaying = useSyncExternalStore(subscribe, getSnapshot, () => false);
  const [localPlaying, setLocalPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const playing = storageKey ? storedPlaying : localPlaying;
  const safeIndex = length === 0 ? 0 : Math.min(index, length - 1);

  useEffect(() => {
    if (!playing || length < 2) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % length);
    }, COMPARISON_CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [playing, length]);

  function setPlaying(value: SetStateAction<boolean>) {
    const next = typeof value === "function" ? value(playing) : value;
    if (storageKey && length >= 2) {
      window.localStorage.setItem(storageKey, next ? "on" : "off");
      window.dispatchEvent(new Event(playbackEventName(storageKey)));
      return;
    }
    setLocalPlaying(next);
  }

  return { index: safeIndex, setIndex, playing, setPlaying };
}

export function ComparisonCycleControls({
  length,
  index,
  playing,
  onPrevious,
  onNext,
  onToggle,
}: {
  length: number;
  index: number;
  playing: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToggle: () => void;
}) {
  if (length < 1) {
    return null;
  }

  const single = length < 2;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-base" aria-live="polite">
        Comparison {index + 1} of {length}
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button type="button" size="lg" variant="outline" className="w-full" onClick={onPrevious} disabled={single}>
          Previous comparison
        </Button>
        <Button type="button" size="lg" variant="outline" className="w-full" onClick={onNext} disabled={single}>
          Next comparison
        </Button>
      </div>
      <Button
        type="button"
        size="lg"
        variant={playing ? "secondary" : "outline"}
        className="w-full sm:w-auto"
        aria-pressed={playing}
        onClick={onToggle}
        disabled={single}
      >
        {playing ? "Stop comparison playback" : "Play comparisons"}
      </Button>
      <p className="text-base text-muted-foreground">
        {single
          ? "This treatment has one before-and-after. Another pair joins this card. Each picture then stays for 4 seconds."
          : "Playback stays off until you turn it on. Each comparison stays for 4 seconds."}
      </p>
    </div>
  );
}

export function HomeComparisonControls({
  length,
  index,
  playing,
  onPrevious,
  onNext,
  onToggle,
}: {
  length: number;
  index: number;
  playing: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToggle: () => void;
}) {
  if (length < 2) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-base" aria-live="polite">
        Comparison {index + 1} of {length}
      </p>
      {playing ? null : (
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" size="lg" variant="outline" className="w-full" onClick={onPrevious}>
            <ChevronLeft aria-hidden="true" />
            Previous
          </Button>
          <Button type="button" size="lg" variant="outline" className="w-full" onClick={onNext}>
            Next
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      )}
      <Button
        type="button"
        size="lg"
        variant={playing ? "secondary" : "outline"}
        className="w-full"
        aria-pressed={playing}
        onClick={onToggle}
      >
        {playing ? "Stop comparison playback" : "Play comparisons"}
      </Button>
    </div>
  );
}

export function ComparisonOrderControls({
  frames,
  pending,
  onMove,
}: {
  frames: { id: string; angleName: string }[];
  pending: boolean;
  onMove: (index: number, direction: -1 | 1) => void;
}) {
  if (frames.length < 2) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-base font-semibold">Photograph order</h3>
      <p className="text-base text-muted-foreground">
        The first photograph is shown first. This order is the order the photographs were taken until you change it.
      </p>
      <ol className="flex flex-col gap-2" aria-label="Photograph order">
        {frames.map((frame, index) => (
          <li
            key={frame.id}
            className="flex flex-col gap-2 rounded-lg bg-muted px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="text-base">
              {index + 1}. {frame.angleName}
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="w-full"
                disabled={pending || index === 0}
                onClick={() => onMove(index, -1)}
              >
                Move earlier
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="w-full"
                disabled={pending || index === frames.length - 1}
                onClick={() => onMove(index, 1)}
              >
                Move later
              </Button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
