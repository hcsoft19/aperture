"use client";

import { useState } from "react";
import { SliderAdjustToggle, sliderAdjustClass } from "@/components/slider-adjust";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { CapturePhotoQuality, CaptureSessionView } from "@/features/capture/queries";
import { saveComparisonAction } from "@/features/capture/comparison-actions";
import { recordSuggestionAction } from "@/features/photo-intelligence/actions";
import { AlignmentSuggestion } from "@/features/photo-intelligence/alignment/alignment-suggestion";
import { ALIGNMENT_VERSION, suggestAlignment } from "@/features/photo-intelligence/alignment/suggest";

export function ComparisonPreview({ session }: { session: CaptureSessionView }) {
  const router = useRouter();
  const angles = (session.protocol?.angles ?? []).filter((angle) =>
    session.photos.some((photo) => photo.angleId === angle.id && photo.previewUrl) &&
    session.references.some((photo) => photo.angleId === angle.id && photo.previewUrl),
  );
  const [angleId, setAngleId] = useState(angles[0]?.id ?? "");
  const [referenceId, setReferenceId] = useState(() => session.references.find((photo) => photo.angleId === angles[0]?.id && photo.previewUrl)?.id ?? "");
  const [position, setPosition] = useState(50);
  const [slidersOn, setSlidersOn] = useState(false);
  function savedAlignment(id: string, beforeId: string) {
    const afterId = session.photos.find((photo) => photo.angleId === id)?.id;
    const saved = session.comparisons.find((item) => item.beforeId === beforeId && item.afterId === afterId);
    return saved
      ? saved
      : { x: 0, y: 0, rotation: 0, scale: 1, aligned: false, layout: "side_by_side" as const, syncFraming: false, beforeZoom: 1, afterZoom: 1 };
  }
  const initial = savedAlignment(angles[0]?.id ?? "", referenceId);
  const [alignment, setAlignment] = useState(() => ({ x: initial.x, y: initial.y, rotation: initial.rotation, scale: initial.scale, aligned: initial.aligned }));
  const [layout, setLayout] = useState(initial.layout);
  const [syncFraming, setSyncFraming] = useState(initial.syncFraming);
  const [beforeZoom, setBeforeZoom] = useState(initial.beforeZoom);
  const [afterZoom, setAfterZoom] = useState(initial.afterZoom);
  function restoreSaved(id: string, beforeId: string) {
    const saved = savedAlignment(id, beforeId);
    setAlignment({ x: saved.x, y: saved.y, rotation: saved.rotation, scale: saved.scale, aligned: saved.aligned });
    setLayout(saved.layout);
    setSyncFraming(saved.syncFraming);
    setBeforeZoom(saved.beforeZoom);
    setAfterZoom(saved.afterZoom);
    setMessage("");
  }
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const before = session.references.find((photo) => photo.id === referenceId && photo.angleId === angleId)?.previewUrl;
  const after = session.photos.find((photo) => photo.angleId === angleId)?.previewUrl;

  if (!angles.length || !before || !after) return null;

  return (
    <section className="mt-6" aria-labelledby="comparison-heading">
      <h2 id="comparison-heading" className="text-xl font-semibold">Compare photographs</h2>
      <p className="mt-2 text-base text-muted-foreground">Review the baseline and this follow-up. The original photographs are unchanged.</p>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="lg:sticky lg:top-24">
          {layout !== "slider" ? (
            <div className={layout === "stack" ? "grid gap-2" : "grid grid-cols-1 gap-2 sm:grid-cols-2"}>
              {[{ url: before, label: "Baseline", zoom: beforeZoom }, { url: after, label: "Follow-up", zoom: afterZoom }].map((photo) => (
                <figure key={photo.label} className="min-w-0">
                  <div className="overflow-hidden rounded-lg bg-muted">
                    <Image src={photo.url} alt={`${photo.label} photograph`} width={600} height={800} unoptimized className="aspect-[3/4] max-h-[70dvh] w-full object-contain" style={{ transform: photo.label === "Follow-up" ? `translate(${alignment.x}%, ${alignment.y}%) rotate(${alignment.rotation}deg) scale(${alignment.scale * photo.zoom})` : `scale(${photo.zoom})` }} />
                  </div>
                  <figcaption className="mt-2 text-sm font-medium">{photo.label}</figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="relative aspect-[3/4] max-h-[70dvh] overflow-hidden rounded-lg bg-muted">
              <Image src={before} alt="" fill unoptimized sizes="(min-width: 1024px) 60vw, 100vw" className="object-contain" style={{ transform: `scale(${beforeZoom})` }} />
              <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
                <Image src={after} alt="" fill unoptimized sizes="(min-width: 1024px) 60vw, 100vw" className="object-contain" style={{ transform: `translate(${alignment.x}%, ${alignment.y}%) rotate(${alignment.rotation}deg) scale(${alignment.scale * afterZoom})` }} />
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <label htmlFor="comparison-angle" className="block font-medium">Facial angle</label>
      <select id="comparison-angle" value={angleId} onChange={(event) => { const id = event.target.value; const reference = session.references.find((photo) => photo.angleId === id && photo.previewUrl)?.id ?? ""; setAngleId(id); setReferenceId(reference); restoreSaved(id, reference); }} className="min-h-11 w-full rounded-md border bg-background px-3">
        {angles.map((angle) => <option key={angle.id} value={angle.id}>{angle.name}</option>)}
      </select>
      <label htmlFor="comparison-baseline" className="block font-medium">Baseline photograph</label>
      <select id="comparison-baseline" value={referenceId} onChange={(event) => { setReferenceId(event.target.value); restoreSaved(angleId, event.target.value); }} className="min-h-11 w-full rounded-md border bg-background px-3">
        {session.references.filter((photo) => photo.angleId === angleId && photo.previewUrl).map((photo, index) => <option key={photo.id} value={photo.id}>{photo.capturedAt ? `${photo.capturedAt.slice(0, 10)} · ${photo.capturedAt.slice(11, 16)} UTC` : `Baseline ${index + 1}`}</option>)}
      </select>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Comparison layout">
        {([["side_by_side", "Side by side"], ["slider", "Slider"], ["stack", "Stacked"]] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={layout === value} className="min-h-11 rounded-md border px-3" onClick={() => setLayout(value)}>{label}</button>
        ))}
      </div>
      <SliderAdjustToggle id="comparison-sliders" checked={slidersOn} onChange={setSlidersOn} />
      <p className="text-sm text-muted-foreground">Sliders stay off while you scroll. Turn them on when you want to adjust the comparison.</p>
      {layout === "slider" ? (
        <>
          <label htmlFor="comparison-position" className="block font-medium">Comparison: follow-up on the left, baseline on the right</label>
          <input id="comparison-position" type="range" min="0" max="100" value={position} disabled={!slidersOn} onChange={(event) => setPosition(Number(event.target.value))} className={sliderAdjustClass(slidersOn)} />
          <p className="text-sm text-muted-foreground">Use the slider or arrow keys to change the split.</p>
        </>
      ) : null}
      <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" checked={syncFraming} onChange={(event) => { setSyncFraming(event.target.checked); if (event.target.checked) setAfterZoom(beforeZoom); }} /> Synchronize framing</label>
      <label className="mt-2 block text-sm font-medium">Baseline zoom: {beforeZoom.toFixed(2)}
        <input type="range" min={1} max={3} step={0.01} value={beforeZoom} disabled={!slidersOn} onChange={(event) => { const zoom = Number(event.target.value); setBeforeZoom(zoom); if (syncFraming) setAfterZoom(zoom); }} className={sliderAdjustClass(slidersOn)} />
      </label>
      <label className="mt-2 block text-sm font-medium">Follow-up zoom: {afterZoom.toFixed(2)}
        <input type="range" min={1} max={3} step={0.01} value={afterZoom} disabled={!slidersOn} onChange={(event) => { const zoom = Number(event.target.value); setAfterZoom(zoom); if (syncFraming) setBeforeZoom(zoom); }} className={sliderAdjustClass(slidersOn)} />
      </label>
      <fieldset className="mt-5 grid gap-3 sm:grid-cols-2">
        <legend className="font-medium">Align follow-up</legend>
        {([
          ["x", "Horizontal", -50, 50, 1],
          ["y", "Vertical", -50, 50, 1],
          ["rotation", "Rotation", -30, 30, 1],
          ["scale", "Scale", 0.5, 2, 0.01],
        ] as const).map(([key, label, min, max, step]) => (
          <label key={key} className="text-sm font-medium">{label}: {alignment[key]}
            <input type="range" min={min} max={max} step={step} value={alignment[key]} disabled={!slidersOn} onChange={(event) => setAlignment({ ...alignment, [key]: Number(event.target.value) })} className={sliderAdjustClass(slidersOn)} />
          </label>
        ))}
      </fieldset>
      <label className="mt-4 flex min-h-11 items-center gap-3 text-base font-medium">
        <input type="checkbox" checked={alignment.aligned} onChange={(event) => setAlignment({ ...alignment, aligned: event.target.checked })} />
        Mark this comparison as aligned
      </label>
      <p className="text-sm font-medium" role="status">{alignment.aligned ? "Aligned" : "Not aligned"}</p>
      <AlignmentSuggestion
        suggestion={suggestAlignment({
          sameAngle: true,
          baseline: faceGeometry(session.references.find((photo) => photo.id === referenceId)?.quality),
          followUp: faceGeometry(session.photos.find((photo) => photo.angleId === angleId)?.quality),
        })}
        onAccept={(values) => {
          setAlignment({ ...alignment, ...values, aligned: true });
          const followUp = session.photos.find((photo) => photo.angleId === angleId);
          if (followUp) {
            void recordSuggestionAction({
              kind: "alignment",
              status: "accepted",
              heuristicVersion: ALIGNMENT_VERSION,
              modelId: null,
              confidence: null,
              photoId: followUp.id,
              payload: values,
            });
          }
        }}
        onReject={() => {
          const followUp = session.photos.find((photo) => photo.angleId === angleId);
          if (followUp) {
            void recordSuggestionAction({
              kind: "alignment",
              status: "rejected",
              heuristicVersion: ALIGNMENT_VERSION,
              modelId: null,
              confidence: null,
              photoId: followUp.id,
              payload: { kept: true },
            });
          }
        }}
      />
      <button type="button" disabled={saving} className="mt-4 min-h-11 rounded-md bg-primary px-5 font-medium text-primary-foreground disabled:opacity-50" onClick={async () => {
        const beforePhoto = session.references.find((photo) => photo.id === referenceId && photo.angleId === angleId);
        const afterPhoto = session.photos.find((photo) => photo.angleId === angleId);
        if (!beforePhoto || !afterPhoto) return;
        setSaving(true);
        try {
          const result = await saveComparisonAction({ beforeId: beforePhoto.id, afterId: afterPhoto.id, x: alignment.x, y: alignment.y, rotation: alignment.rotation, scale: alignment.scale, aligned: alignment.aligned, layout, syncFraming, beforeZoom, afterZoom });
          setMessage(result.message);
          if (result.ok) router.refresh();
        } catch {
          setMessage("The comparison could not be saved.");
        } finally {
          setSaving(false);
        }
      }}>Save comparison</button>
      <p role="status" className="mt-2 text-sm">{message}</p>
        </div>
      </div>
    </section>
  );
}

function faceGeometry(quality: CapturePhotoQuality | null | undefined) {
  if (!quality || quality.faceCenterX === null || quality.faceCenterY === null || quality.faceWidth === null) {
    return null;
  }
  return { centerX: quality.faceCenterX, centerY: quality.faceCenterY, width: quality.faceWidth, roll: null };
}
