"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Columns2, Layers2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { SliderAdjustToggle, sliderAdjustClass } from "@/components/slider-adjust";
import { saveComparisonOrderAction } from "@/features/comparisons/actions";
import {
  ComparisonCycleControls,
  ComparisonOrderControls,
  useComparisonCycle,
} from "@/features/comparisons/cycle-controls";
import { galleryDate, galleryPhotoTransform, genderLabel, type GalleryFrame, type GalleryResult } from "./models";

export function ResultView({ result: source }: { result: GalleryResult }) {
  const [frames, setFrames] = useState<GalleryFrame[]>(source.frames ?? []);
  const [orderMessage, setOrderMessage] = useState<string | null>(null);
  const [orderPending, setOrderPending] = useState(false);
  const cycle = useComparisonCycle(frames.length);
  const shown = frames.length > 1 ? (frames[cycle.index] ?? frames[0]) : undefined;
  const result: GalleryResult = shown
    ? {
        ...source,
        id: shown.id,
        angleName: shown.angleName,
        alignment: shown.alignment,
        before: shown.before,
        after: shown.after,
        shared: shown.shared,
      }
    : source;
  const [mode, setMode] = useState<"pair" | "slider" | "stack">(() =>
    result.alignment.layout === "side_by_side" ? "pair" : result.alignment.layout,
  );
  const [split, setSplit] = useState(50);
  const [slidersOn, setSlidersOn] = useState(false);

  async function moveFrame(index: number, direction: -1 | 1) {
    if (!source.treatmentId) {
      return;
    }
    const next = index + direction;
    if (next < 0 || next >= frames.length) {
      return;
    }
    const reordered = [...frames];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(next, 0, moved);
    const currentId = frames[cycle.index]?.id;
    setFrames(reordered);
    if (currentId) {
      const nextIndex = reordered.findIndex((item) => item.id === currentId);
      if (nextIndex >= 0) {
        cycle.setIndex(nextIndex);
      }
    }
    setOrderPending(true);
    const saved = await saveComparisonOrderAction({
      treatmentId: source.treatmentId,
      comparisonIds: reordered.map((item) => item.id),
    });
    setOrderMessage(saved.message);
    setOrderPending(false);
    if (!saved.ok) {
      setFrames(frames);
    }
  }
  const treatmentUrl = `/patients/${result.patientId}/treatments/${result.treatmentId}`;
  const beforeTransform = galleryPhotoTransform(result.alignment, "before");
  const afterTransform = galleryPhotoTransform(result.alignment, "after");
  return (
    <div className="grid gap-7 lg:grid-cols-[1.5fr_1fr]">
      <div className="min-w-0">
        {!result.isPlate && result.entryKind !== "session" && (
          <div
            className="mb-4 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap"
            role="group"
            aria-label="Comparison view"
          >
            <button
              type="button"
              aria-pressed={mode === "pair"}
              onClick={() => setMode("pair")}
              className={buttonVariants({
                variant: mode === "pair" ? "secondary" : "ghost",
                size: "lg",
                className: "w-full sm:w-auto",
              })}
            >
              <Columns2 aria-hidden="true" />
              Side by side
            </button>
            <button
              type="button"
              aria-pressed={mode === "slider"}
              onClick={() => setMode("slider")}
              className={buttonVariants({
                variant: mode === "slider" ? "secondary" : "ghost",
                size: "lg",
                className: "w-full sm:w-auto",
              })}
            >
              <Layers2 aria-hidden="true" />
              Compare slider
            </button>
            <button type="button" aria-pressed={mode === "stack"} onClick={() => setMode("stack")} className={buttonVariants({ variant: mode === "stack" ? "secondary" : "ghost", size: "lg", className: "w-full sm:w-auto" })}>Stacked</button>
          </div>
        )}
        {result.entryKind === "session" && result.before.url ? (
          <figure>
            <Image
              src={result.before.url}
              alt={result.angleName}
              width={result.before.width ?? 800}
              height={result.before.height ?? 1000}
              unoptimized
              className="h-auto max-h-[70vh] w-full rounded-xl bg-muted object-contain"
            />
            <figcaption className="mt-4 text-base leading-7 text-muted-foreground">
              {result.angleName} · {galleryDate(result.before.date)}. This is the
              cover photograph from the newest finished session. The other
              photographs stay on the treatment.
            </figcaption>
          </figure>
        ) : result.isPlate && result.before.url ? (
          <figure>
            <Image
              src={result.before.url}
              alt={result.treatmentName}
              width={result.before.width ?? 800}
              height={result.before.height ?? 800}
              unoptimized
              className="h-auto max-h-[75vh] w-full rounded-xl bg-muted object-contain"
            />
            <figcaption className="mt-3 text-sm text-muted-foreground">
              Published comparison plate, preserved as supplied by its creator.
            </figcaption>
          </figure>
        ) : !result.before.url || !result.after.url ? (
          <div
            role="status"
            className="rounded-xl bg-muted p-6 text-base leading-7"
          >
            The photographs could not be loaded. Close and reopen this result to
            try again.
          </div>
        ) : mode !== "slider" ? (
          <div
            className={
              mode === "stack"
                ? "grid min-w-0 gap-3"
                : "grid min-w-0 max-w-full grid-cols-1 gap-3 overflow-hidden sm:grid-cols-2"
            }
          >
            {[
              { ...result.before, label: "Before", transform: beforeTransform },
              { ...result.after, label: "After", transform: afterTransform },
            ].map((photo) => (
              <figure key={photo.label} className="min-w-0">
                <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted">
                  <Image
                    src={photo.url!}
                    alt={`${photo.label}: ${result.angleName}`}
                    fill
                    unoptimized
                    sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 100vw"
                    className="object-contain"
                    style={{ transform: photo.transform }}
                  />
                </div>
                <figcaption className="mt-3 text-base font-medium">
                  {photo.label}
                  <span className="mt-1 block text-sm font-normal text-muted-foreground">
                    {galleryDate(photo.date)}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="min-w-0 max-w-full">
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted">
              <Image
                src={result.before.url}
                alt={`Before: ${result.angleName}`}
                fill
                unoptimized
                sizes="(min-width: 1024px) 600px, 100vw"
                className="object-contain"
                style={{ transform: beforeTransform }}
              />
              <div
                className="absolute inset-0"
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
              >
                <Image
                  src={result.after.url}
                  alt={`After: ${result.angleName}`}
                  fill
                  unoptimized
                  sizes="(min-width: 1024px) 600px, 100vw"
                  className="object-contain"
                  style={{ transform: afterTransform }}
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                style={{ left: `${split}%` }}
              />
              {split > 0 ? (
                <span className="absolute top-3 left-3 rounded bg-card/95 px-2 py-1 text-sm">
                  After
                </span>
              ) : null}
              {split < 100 ? (
                <span className="absolute top-3 right-3 rounded bg-card/95 px-2 py-1 text-sm">
                  Before
                </span>
              ) : null}
            </div>
            <SliderAdjustToggle id={`result-sliders-${result.id}`} checked={slidersOn} onChange={setSlidersOn} />
            <label
              className="mt-4 block text-base font-medium"
              htmlFor={`result-split-${result.id}`}
            >
              Compare before and after
            </label>
            <input
              id={`result-split-${result.id}`}
              type="range"
              min="0"
              max="100"
              value={split}
              disabled={!slidersOn}
              onChange={(event) => setSplit(Number(event.target.value))}
              className={sliderAdjustClass(slidersOn)}
            />
            <p className="text-sm text-muted-foreground">
              Turn on Adjust with sliders, then move the slider or use the arrow keys. Alignment applies to the
              after photo only.
            </p>
          </div>
        )}
      </div>
      <aside className="flex flex-col gap-5 rounded-2xl border border-border bg-muted/40 p-5">
        <div>
          <p className="eyebrow mb-2 text-primary">
            {result.entryKind === "demo"
              ? "Licensed reference example"
              : "Patient journey"}
          </p>
          <Link
            href={
              result.patientId
                ? `/patients/${result.patientId}`
                : "#reference-credits"
            }
            className="inline-flex min-h-11 items-center gap-2 text-xl font-medium text-primary hover:underline"
          >
            {result.patientName}
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <dl className="grid grid-cols-2 gap-5 text-base">
          <Detail label="Body area" value={result.bodyArea} />
          <Detail label="View" value={result.angleName} />
          <Detail label="Category" value={result.category} />
          <Detail label="Procedure / type" value={result.procedure} />
          <Detail label="Product / drug" value={result.product} />
          <Detail
            label="Patient gender"
            value={genderLabel(result.patientGender)}
          />
          <Detail
            label="Uploaded"
            value={result.uploadedAt ? galleryDate(result.uploadedAt) : ""}
          />
          <Detail
            label="Alignment"
            value={result.alignment.aligned ? "Marked aligned" : "Not aligned"}
          />
          <Detail
            label="Patient sharing"
            value={result.shared ? "Shared with patient" : "Private to clinic"}
          />
          <Detail label="Saved" value={galleryDate(result.createdAt)} />
        </dl>
        {result.patientId && result.entryKind !== "demo" ? (
          <div className="flex flex-wrap gap-2">
            {result.before.photoId ? (
              <Link href={`/patients/${result.patientId}/photos/${result.before.photoId}/edit?from=/results/${result.id}`} className={buttonVariants({ variant: "outline", size: "lg" })}>Edit baseline</Link>
            ) : null}
            {result.after.photoId ? (
              <Link href={`/patients/${result.patientId}/photos/${result.after.photoId}/edit?from=/results/${result.id}`} className={buttonVariants({ variant: "outline", size: "lg" })}>Edit follow-up</Link>
            ) : null}
          </div>
        ) : null}
        {result.entryKind === "demo" ? (
          <div id="reference-credits" className="space-y-3 text-sm leading-6">
            <p className="font-medium text-primary">
              Licensed reference demonstration. These are not this clinic’s
              patients or treatment results. Dates in this demo are
              illustrative; patient gender is not inferred.
            </p>
            {result.sourceCredits.map((credit) => (
              <p key={credit.url}>
                <a
                  href={credit.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {credit.title}
                </a>{" "}
                by {credit.author} ·{" "}
                <a
                  href={credit.licenseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {credit.license}
                </a>
                . Original image unchanged; preview resized.
              </p>
            ))}
          </div>
        ) : null}
        {result.notes ? (
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">
              Treatment notes
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-base leading-7">
              {result.notes}
            </p>
          </div>
        ) : null}
        {frames.length > 1 ? (
          <div className="flex flex-col gap-3">
            <ComparisonCycleControls
              length={frames.length}
              index={cycle.index}
              playing={cycle.playing}
              onPrevious={() => cycle.setIndex((cycle.index - 1 + frames.length) % frames.length)}
              onNext={() => cycle.setIndex((cycle.index + 1) % frames.length)}
              onToggle={() => cycle.setPlaying((current) => !current)}
            />
            {source.treatmentId ? (
              <ComparisonOrderControls
                frames={frames}
                pending={orderPending}
                onMove={(index, direction) => void moveFrame(index, direction)}
              />
            ) : null}
            {orderPending ? <p className="text-base text-muted-foreground" role="status">Saving order…</p> : null}
            {orderMessage ? <p className="text-base text-muted-foreground" role="status">{orderMessage}</p> : null}
          </div>
        ) : null}
        <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4">
          {result.entryKind !== "demo" && (
            <>
              <Link
                href={treatmentUrl}
                className={buttonVariants({ size: "lg" })}
              >
                Open treatment <ArrowUpRight aria-hidden="true" />
              </Link>
              <Link
                href={`/capture/${result.after.sessionId ?? result.before.sessionId}`}
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Review session photographs
              </Link>
            </>
          )}
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Original photographs stay unchanged. Gallery access is limited to
            your clinic.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium">
        {value || "Not recorded"}
      </dd>
    </div>
  );
}
