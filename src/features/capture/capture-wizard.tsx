"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  cancelCaptureAction,
  discardPhotoAction,
  finalizePhotoAction,
  finishCaptureAction,
  preparePhotoAction,
  setSessionGuidelineAction,
} from "@/features/capture/actions";
import { AngleGuide, faceGuideLeft } from "@/features/capture/angle-guide";
import { guidanceTakeCue } from "@/features/capture/guidance/analyze";
import { assessSource } from "@/features/capture/guidance/sample";
import type { CaptureAssessment } from "@/features/capture/guidance/schema";
import { useLiveGuidance } from "@/features/capture/guidance/use-live-guidance";
import { describePhotograph, frameFromVideo, isCaptureMime, jpegFromDecodedBitmap } from "@/features/capture/media";
import { recordCaptureQualityAction, saveCaptureSettingsAction } from "@/features/capture/quality-actions";
import type { CaptureSessionView } from "@/features/capture/queries";
import { reviewSession } from "@/features/photo-intelligence/completeness/review";
import { SessionReview } from "@/features/photo-intelligence/completeness/session-review";
import { SetupSuggestions } from "@/features/photo-intelligence/setup-suggestions";
import { GuidelineSelect } from "@/features/guidelines/guideline-select";
import type { GuidelineChoice } from "@/features/guidelines/model";
import { photographEditHref, referenceForCapture, savedVisitStep } from "@/features/capture/next-step";
import { sameVisitExplanation, savedAngleMessage, sessionTypeLabel, sessionVisitPhrase } from "@/features/patients/labels";
import { createClient } from "@/lib/supabase/client";

const FACE_CHECKS = [
  { id: "guide", label: "The face matches the guide." },
  { id: "light", label: "The lighting is even." },
  { id: "expression", label: "The expression is neutral." },
] as const;

const OPEN_CHECKS = [
  { id: "subject", label: "The subject matches this step." },
  { id: "light", label: "The lighting is even." },
  { id: "clear", label: "The photograph is clear enough to keep." },
] as const;

const FREE_CHECKS = [
  { id: "keep", label: "This is the photograph to keep." },
] as const;

function checksFor(free: boolean, pose: string) {
  if (free) {
    return FREE_CHECKS;
  }
  if (pose === "open") {
    return OPEN_CHECKS;
  }
  return FACE_CHECKS;
}

type CaptureWizardProps = {
  session: CaptureSessionView;
  guidanceEnabled?: boolean;
  guidelines?: GuidelineChoice[];
};

export function CaptureWizard({ session, guidanceEnabled = false, guidelines = [] }: CaptureWizardProps) {
  const router = useRouter();
  const angles = session.protocol?.angles ?? [];
  const [savedExtra, setSavedExtra] = useState<string[]>([]);
  const saved = new Set([...session.photos.flatMap((photo) => (photo.angleId ? [photo.angleId] : [])), ...savedExtra]);
  const firstOpen = angles.findIndex((angle) => !saved.has(angle.id));
  const [angleIndex, setAngleIndex] = useState(firstOpen === -1 ? 0 : firstOpen);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<Blob | null>(null);
  const [source, setSource] = useState<"camera" | "gallery">("camera");
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const [reviewAssessment, setReviewAssessment] = useState<CaptureAssessment | null>(null);
  const [overrideReason, setOverrideReason] = useState("");
  const [guidanceOn, setGuidanceOn] = useState(session.guidanceEnabled);
  const [showPreviousPhotograph, setShowPreviousPhotograph] = useState(true);
  const [showAngleHelp, setShowAngleHelp] = useState(false);
  const [savedHold, setSavedHold] = useState<{ photoId: string; previewUrl: string | null; angleName: string } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const free = !session.protocol;
  const angle = angles[angleIndex];
  const pose = free ? "open" : (angle?.pose ?? "front");
  const reviewChecks = checksFor(free, pose);
  const uploadedCount = session.photos.length;
  const reference = referenceForCapture({
    unguided: free,
    angleId: angle?.id ?? null,
    savedCount: uploadedCount,
    references: session.references,
  });
  const alreadySaved = angle ? saved.has(angle.id) : false;
  const locked = session.status !== "draft";
  const guidanceActive = guidanceEnabled && guidanceOn && !free;
  const baseline = reference?.quality?.faceCenterX != null && reference.quality.faceCenterY != null && reference.quality.faceWidth != null
    ? { centerX: reference.quality.faceCenterX, centerY: reference.quality.faceCenterY, width: reference.quality.faceWidth }
    : null;
  const liveAssessment = useLiveGuidance({
    videoRef,
    enabled: guidanceActive && !locked && !pendingFile && !alreadySaved,
    angleCode: angle?.code ?? "front",
    pose,
    baseline,
  });

  useEffect(() => {
    if (locked || pendingFile || savedHold) {
      return;
    }

    let cancelled = false;
    const video = videoRef.current;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraMessage("This browser cannot open a camera. You can use a saved photograph instead.");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }
        setCameraMessage(null);
      } catch {
        setCameraMessage("The camera is unavailable. Allow camera access, or use a saved photograph.");
      }
    }

    void start();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [facing, locked, pendingFile, savedHold, angleIndex]);

  function releaseHold() {
    if (savedHold?.previewUrl) {
      URL.revokeObjectURL(savedHold.previewUrl);
    }
    setSavedHold(null);
  }

  function resetReview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setPendingFile(null);
    setChecks({});
    setReviewAssessment(null);
    setOverrideReason("");
    setMessage(null);
  }

  async function rememberAssessment(file: Blob) {
    if (!guidanceActive) {
      setReviewAssessment(null);
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const width = 256;
      const height = Math.max(2, Math.round((bitmap.height / Math.max(bitmap.width, 1)) * width));
      const result = await assessSource({
        source: bitmap,
        width,
        height,
        angleCode: angle?.code ?? "front",
        pose,
        previous: null,
        baseline,
      });
      bitmap.close();
      setReviewAssessment(result.assessment);
    } catch {
      setReviewAssessment(null);
    }
  }

  async function captureFrame() {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    const blob = await frameFromVideo(video);
    if (!blob) {
      setMessage("The photograph could not be taken.");
      return;
    }
    const track = streamRef.current?.getVideoTracks()[0];
    const mode = track?.getSettings().facingMode;
    if (mode === "user" || mode === "environment") {
      setFacing(mode);
    }
    releaseHold();
    setSource("camera");
    setPendingFile(blob);
    setPreviewUrl(URL.createObjectURL(blob));
    setChecks({});
    setMessage(null);
    await rememberAssessment(blob);
  }

  async function chooseSavedPhotograph(file: File | undefined) {
    if (!file) {
      return;
    }

    let photograph: Blob | null = file;
    if (!isCaptureMime(file.type)) {
      photograph = file.type === "" ? await jpegFromDecodedBitmap(file) : null;
    }
    if (!photograph) {
      setMessage("Use a JPEG, PNG, or WebP photograph.");
      return;
    }

    releaseHold();
    setSource("gallery");
    setPendingFile(photograph);
    setPreviewUrl(URL.createObjectURL(photograph));
    setChecks({});
    setMessage(null);
    await rememberAssessment(photograph);
  }

  async function acceptPhotograph(editAfter = false) {
    const stepId = free ? null : angle?.id;
    if (!pendingFile || (!free && !stepId)) {
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const details = await describePhotograph(pendingFile);
      if (!details) {
        setMessage("This photograph could not be read. Choose a valid JPEG, PNG, or WebP file up to 10 MB.");
        return;
      }
      if (Math.min(details.width, details.height) < 1000) {
        setMessage("Use a photograph at least 1000 pixels on the shortest side.");
        return;
      }

      const prepared = await preparePhotoAction({
        sessionId: session.id,
        angleId: stepId ?? null,
        source,
        mimeType: details.mimeType,
        width: details.width,
        height: details.height,
        fileSizeBytes: details.fileSizeBytes,
        sha256: details.sha256,
        cameraFacing: source === "camera" ? facing : null,
        overlayOpacity: showPreviousPhotograph && reference?.previewUrl ? 0.45 : null,
        referencePhotoId: reference?.id ?? null,
      });

      if (prepared.status === "error") {
        setMessage(prepared.message);
        return;
      }

      const supabase = createClient();
      const upload = await supabase.storage.from("clinical-photos").upload(prepared.storagePath, pendingFile, {
        contentType: details.mimeType,
        upsert: false,
      });

      if (upload.error) {
        await discardPhotoAction({ sessionId: session.id, photoId: prepared.photoId });
        setMessage("The photograph could not be saved.");
        return;
      }

      const finalized = await finalizePhotoAction({ sessionId: session.id, photoId: prepared.photoId });
      if (finalized.status === "error") {
        setMessage(finalized.message);
        return;
      }
      let note: string | null = null;
      if (guidanceActive && reviewAssessment) {
        const noted = await recordCaptureQualityAction({
          sessionId: session.id,
          photoId: prepared.photoId,
          assessment: reviewAssessment,
          overrideReason: reviewAssessment.status === "poor" ? overrideReason : null,
        });
        if (noted.status === "error") {
          note = noted.message;
        }
      }

      if (stepId) {
        setSavedExtra((current) => [...current, stepId]);
      }
      const heldPreview = previewUrl;
      setPreviewUrl(null);
      setPendingFile(null);
      setChecks({});
      setReviewAssessment(null);
      setOverrideReason("");
      setMessage(note);
      if (editAfter && session.patientId) {
        if (heldPreview) {
          URL.revokeObjectURL(heldPreview);
        }
        router.push(photographEditHref(session.patientId, prepared.photoId, `/capture/${session.id}`));
        router.refresh();
        return;
      }
      setSavedHold({
        photoId: prepared.photoId,
        previewUrl: heldPreview,
        angleName: angle?.name ?? "Photograph",
      });
      router.refresh();
    } catch {
      setMessage("The photograph could not be saved. Try again or choose another photograph.");
    } finally {
      setSaving(false);
    }
  }

  async function finish(kind: "complete" | "cancel") {
    setSaving(true);
    setMessage(null);
    const action = kind === "complete" ? finishCaptureAction : cancelCaptureAction;
    try {
      const result = await action({ sessionId: session.id, missingReason: reason });
      if (result?.status === "error") {
        setMessage(result.message);
        setSaving(false);
      }
    } catch (error) {
      unstable_rethrow(error);
      setMessage("The session could not be finished.");
      setSaving(false);
    }
  }

  if (!free && !angle) {
    return (
      <div className="flex flex-col gap-3">
        <SessionGuidelineBar sessionId={session.id} currentCode="" guidelines={guidelines} />
        <p className="text-base text-muted-foreground">This guideline has no photographs.</p>
      </div>
    );
  }

  const savedPhoto = angle ? session.photos.find((photo) => photo.angleId === angle.id) ?? null : null;
  const checksComplete = reviewChecks.every((item) => checks[item.id]);
  const requiredCount = angles.filter((item) => item.required).length;
  const savedRequiredCount = angles.filter((item) => item.required && saved.has(item.id)).length;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-base text-muted-foreground">
          {session.patientName} · {session.treatmentName}
        </p>
        <p className="mt-1 text-base font-medium text-primary">{sessionTypeLabel(session.sessionType)}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{free ? "Photographs" : angle?.name}</h1>
        <p className="mt-1 text-base text-muted-foreground">
          {free
            ? `No guideline. Each photograph you add stays in this ${sessionVisitPhrase(session.sessionType)}.`
            : `${angle?.required === false ? "Optional · " : ""}Photograph ${angleIndex + 1} of ${angles.length} in this ${sessionVisitPhrase(session.sessionType)}`}
        </p>
        <p className="mt-1 text-base leading-7 text-muted-foreground">{sameVisitExplanation(session.sessionType)}</p>
      </div>
      {!locked ? (
        <SessionGuidelineBar
          sessionId={session.id}
          currentCode={session.protocol?.code ?? ""}
          guidelines={guidelines}
        />
      ) : null}
      {message ? (
        <p className="text-base text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      {free ? null : (
      <div className="scroll-row" role="group" aria-label="Guideline photographs">
        {angles.map((item, index) => {
          const done = saved.has(item.id);
          const current = index === angleIndex;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={current ? "true" : undefined}
              onClick={() => {
                resetReview();
                releaseHold();
                setShowPreviousPhotograph(true);
                setAngleIndex(index);
              }}
              className={
                current
                  ? "inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-base font-medium text-primary-foreground"
                  : done
                    ? "inline-flex min-h-11 items-center rounded-full bg-secondary px-4 text-base font-medium text-secondary-foreground"
                    : "inline-flex min-h-11 items-center rounded-full bg-muted px-4 text-base font-medium"
              }
            >
              {angleChipLabel(item.name, item.required, done)}
            </button>
          );
        })}
      </div>
      )}
      <div className="relative h-[min(42dvh,440px)] overflow-hidden rounded-2xl bg-black ring-2 ring-primary/50 sm:h-[68dvh]">
        {pendingFile && previewUrl ? (
          // The review image is a local photograph that has not been uploaded yet.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt={`Review of ${angle?.name ?? "photograph"}`} className="absolute inset-0 size-full object-contain" />
        ) : savedHold?.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={savedHold.previewUrl} alt={savedHold.angleName} className="absolute inset-0 size-full object-contain" />
        ) : savedPhoto?.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={savedPhoto.previewUrl} alt={angle?.name ?? "Saved photograph"} className="absolute inset-0 size-full object-contain" />
        ) : (
          <video ref={videoRef} className="absolute inset-0 size-full object-contain" playsInline muted autoPlay />
        )}
        {pendingFile || savedPhoto || savedHold ? (
          <p className="pointer-events-none absolute top-3 left-3 rounded-full bg-card/95 px-3 py-1 text-base font-medium text-primary">
            {pendingFile ? "Review" : "Saved photograph"}
          </p>
        ) : null}
        {!pendingFile && !savedPhoto ? (
          <>
            {showPreviousPhotograph && reference?.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={reference.previewUrl}
                alt="Baseline photograph"
                className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-45"
              />
            ) : null}
            {pose === "open" ? null : (
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute top-[8%] left-1/2 h-[84%] w-px -translate-x-1/2 bg-white/80" />
              <div
                className="absolute top-1/2 h-[68%] w-[52%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-white/80"
                style={{ left: faceGuideLeft(pose) }}
              />
              {showAngleHelp ? <AngleGuide pose={pose} name={angle?.name ?? "This angle"} /> : null}
            </div>
            )}
          </>
        ) : null}
        {!pendingFile && !savedPhoto && !savedHold && !locked && !alreadySaved ? (
          <button
            type="button"
            className="absolute inset-0 z-[1] sm:hidden"
            aria-label="Take photograph"
            disabled={Boolean(cameraMessage)}
            onClick={() => void captureFrame()}
          />
        ) : null}
        {reference?.previewUrl && !pendingFile && !savedPhoto && !locked && !alreadySaved ? (
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="absolute bottom-3 left-1/2 z-10 w-[min(100%-1.5rem,20rem)] -translate-x-1/2 bg-card/95"
            aria-pressed={showPreviousPhotograph}
            onClick={() => setShowPreviousPhotograph((current) => !current)}
          >
            {showPreviousPhotograph ? "Hide previous photograph" : "Show previous photograph"}
          </Button>
        ) : null}
      </div>
      {pose !== "open" && !pendingFile && !savedPhoto ? (
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="w-full"
          aria-pressed={showAngleHelp}
          onClick={() => setShowAngleHelp((current) => !current)}
        >
          {showAngleHelp ? "Hide angle help" : "Show angle help"}
        </Button>
      ) : null}
      {!pendingFile && !savedPhoto && !savedHold && !locked && !alreadySaved ? (
        <p className="text-base text-muted-foreground sm:hidden">Tap the picture to take the photograph.</p>
      ) : null}
      {cameraMessage && !pendingFile && !savedPhoto ? (
        <p className="text-base text-muted-foreground" role="status">
          {cameraMessage}
        </p>
      ) : null}
      {guidanceActive && !pendingFile && !savedPhoto && liveAssessment ? (
        <div className="flex flex-col gap-1" role="status">
          <p className="text-base font-medium">{guidanceTakeCue(liveAssessment.status)}</p>
          <p className="text-base text-muted-foreground">{liveAssessment.instruction}</p>
          {liveAssessment.status === "poor" ? (
            <p className="text-base text-muted-foreground">
              Capture still takes the picture. Write a short reason only if you keep one that is not ready.
            </p>
          ) : liveAssessment.status === "warning" ? (
            <p className="text-base text-muted-foreground">You can take the photograph now.</p>
          ) : (
            <p className="text-base text-muted-foreground">Tap Capture.</p>
          )}
        </div>
      ) : null}
      {free && !pendingFile && session.photos.length > 0 ? (
        <ul className="scroll-row" aria-label="Saved photographs">
          {session.photos.map((photo, index) => (
            <li key={photo.id} className="w-24 shrink-0">
              {photo.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo.previewUrl}
                  alt={`Saved photograph ${index + 1}`}
                  className="h-24 w-24 rounded-xl object-cover ring-1 ring-foreground/10"
                />
              ) : (
                <p className="flex h-24 w-24 items-center justify-center rounded-xl bg-muted text-base">
                  {index + 1}
                </p>
              )}
              {session.patientId ? (
                <Link
                  href={photographEditHref(session.patientId, photo.id, `/capture/${session.id}`)}
                  className="mt-1 flex min-h-11 items-center text-base font-medium text-primary"
                >
                  Edit
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {savedHold && !pendingFile ? (
        <SavedVisitActions
          session={session}
          photoId={savedHold.photoId}
          remainingAngles={angles.filter((item) => !saved.has(item.id)).length}
          saving={saving}
          onFinish={() => void finish("complete")}
          onNextAngle={() => {
            const next = angles.findIndex((item) => !saved.has(item.id));
            releaseHold();
            if (next >= 0) {
              setAngleIndex(next);
            }
          }}
          onAddAnother={releaseHold}
        />
      ) : locked || alreadySaved ? (
        <div className="flex flex-col gap-3">
          <p className="text-base text-muted-foreground">
            {alreadySaved ? savedAngleMessage(angle?.name ?? "This photograph", session.sessionType) : "This session is closed."}
          </p>
          {alreadySaved && savedPhoto && session.patientId ? (
            <Link
              href={photographEditHref(session.patientId, savedPhoto.id, `/capture/${session.id}`)}
              className={buttonVariants({ size: "lg", variant: "outline", className: "w-full" })}
            >
              Edit this photograph
            </Link>
          ) : null}
        </div>
      ) : pendingFile ? (
        <div className="flex flex-col gap-3">
          {reviewAssessment ? (
            <div className="flex flex-col gap-1" role="status">
              <p className="text-base font-medium">{guidanceTakeCue(reviewAssessment.status)}</p>
              <p className="text-base text-muted-foreground">{reviewAssessment.instruction}</p>
            </div>
          ) : null}
          {reviewAssessment?.status === "poor" ? (
            <label className="flex flex-col gap-2 text-base font-medium" htmlFor="override-reason">
              Reason for using this photograph
              <Textarea
                id="override-reason"
                value={overrideReason}
                onChange={(event) => setOverrideReason(event.target.value)}
                placeholder="Write a short reason to keep this photograph, or tap Retake."
              />
            </label>
          ) : null}
          {reviewChecks.map((item) => (
            <label key={item.id} className="flex min-h-14 items-center gap-3 rounded-xl bg-card px-4 text-base ring-1 ring-foreground/10">
              <input
                type="checkbox"
                className="size-6"
                checked={Boolean(checks[item.id])}
                onChange={(event) => setChecks((current) => ({ ...current, [item.id]: event.target.checked }))}
              />
              {item.label}
            </label>
          ))}
          <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex flex-col gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-md lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
            <Button type="button" size="lg" className="w-full" onClick={() => void acceptPhotograph()} disabled={saving || !checksComplete || (reviewAssessment?.status === "poor" && overrideReason.trim().length < 3)}>
              {saving ? "Saving…" : "Use this photograph"}
            </Button>
            {session.patientId ? (
              <Button type="button" size="lg" variant="outline" className="w-full" onClick={() => void acceptPhotograph(true)} disabled={saving || !checksComplete || (reviewAssessment?.status === "poor" && overrideReason.trim().length < 3)}>
                {saving ? "Saving…" : "Save and edit"}
              </Button>
            ) : null}
            <Button type="button" size="lg" variant="outline" className="w-full" onClick={resetReview} disabled={saving}>
              Retake
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3">
            <Button type="button" size="lg" className="w-full" onClick={() => void captureFrame()} disabled={Boolean(cameraMessage)}>
              Capture
            </Button>
            <Button type="button" size="lg" variant="outline" className="w-full" onClick={() => setFacing((current) => (current === "environment" ? "user" : "environment"))}>
              Switch camera
            </Button>
          </div>
          <label className={buttonVariants({ size: "lg", variant: "outline", className: "w-full cursor-pointer" })}>
            Use a saved photograph
            <input
              id="gallery-photo"
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => void chooseSavedPhotograph(event.target.files?.[0])}
            />
          </label>
        </div>
      )}
      {free ? null : (
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" size="lg" variant="outline" className="w-full" disabled={angleIndex === 0} onClick={() => { resetReview(); releaseHold(); setShowPreviousPhotograph(true); setAngleIndex((current) => current - 1); }}>
          Previous
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="w-full"
          disabled={angleIndex >= angles.length - 1}
          onClick={() => { resetReview(); releaseHold(); setShowPreviousPhotograph(true); setAngleIndex((current) => current + 1); }}
        >
          Next photograph
        </Button>
      </div>
      )}
      {!locked ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          <details className="rounded-2xl bg-card p-3 ring-1 ring-foreground/10">
            <summary className="min-h-11 cursor-pointer text-base font-medium">Session details</summary>
            <div className="mt-3 flex flex-col gap-3">
              <SessionReview
                unguided={free}
                review={reviewSession(
                  angles.map((item) => ({ id: item.id, name: item.name, required: item.required })),
                  session.photos.flatMap((photo) => (photo.angleId ? [{ id: photo.id, angleId: photo.angleId }] : [])),
                )}
              />
              {angle ? <p className="text-base leading-7">{angle.instructions}</p> : (
                <p className="text-base leading-7">Save each photograph as it is. Nothing in this session has to match a pose.</p>
              )}
              <Label htmlFor="missing-reason">Missing angles</Label>
              <Textarea
                id="missing-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Required when the series is incomplete."
              />
              {guidanceActive ? <SavedGuidance session={session} /> : null}
              {guidanceEnabled && session.canManageGuidance ? (
                <label className="flex min-h-11 items-center gap-3 text-base">
                  <input
                    type="checkbox"
                    checked={guidanceOn}
                    onChange={(event) => {
                      const next = event.target.checked;
                      setGuidanceOn(next);
                      void saveCaptureSettingsAction({ guidanceEnabled: next });
                    }}
                  />
                  Smart guidance for this clinic
                </label>
              ) : null}
            </div>
          </details>
          <div className="flex flex-col gap-3">
            <Button type="button" size="lg" className="w-full" disabled={saving} onClick={() => void finish("complete")}>
              Finish session
            </Button>
            <Button type="button" size="lg" variant="outline" className="w-full" disabled={saving} onClick={() => void finish("cancel")}>
              {uploadedCount === 0 ? "Discard session" : "Cancel session"}
            </Button>
          </div>
          <p className="text-base text-muted-foreground">
            {free
              ? `${uploadedCount} ${uploadedCount === 1 ? "photograph" : "photographs"} saved.`
              : `${savedRequiredCount} of ${requiredCount} required photographs saved.`}
          </p>
        </form>
      ) : (
        <p className="text-base text-muted-foreground">
          This session is {session.status}. {uploadedCount} {uploadedCount === 1 ? "photograph was" : "photographs were"} saved.
        </p>
      )}
    </div>
  );
}

function SavedVisitActions({
  session,
  photoId,
  remainingAngles,
  saving,
  onFinish,
  onNextAngle,
  onAddAnother,
}: {
  session: CaptureSessionView;
  photoId: string;
  remainingAngles: number;
  saving: boolean;
  onFinish: () => void;
  onNextAngle: () => void;
  onAddAnother: () => void;
}) {
  const step = savedVisitStep({
    sessionType: session.sessionType,
    unguided: !session.protocol,
    remainingAngles,
  });
  const treatmentHref = session.patientId && session.treatmentId
    ? `/patients/${session.patientId}/treatments/${session.treatmentId}`
    : null;

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <h2 className="text-xl font-semibold">{step.title}</h2>
      <p className="text-base leading-7 text-muted-foreground">{step.detail}</p>
      {step.primary === "finish" ? (
        <Button type="button" size="lg" className="w-full" disabled={saving} onClick={onFinish}>
          {step.primaryLabel}
        </Button>
      ) : (
        <Button type="button" size="lg" className="w-full" onClick={step.primary === "next-angle" ? onNextAngle : onAddAnother}>
          {step.primaryLabel}
        </Button>
      )}
      {step.secondaryLabel ? (
        <Button type="button" size="lg" variant="outline" className="w-full" onClick={onAddAnother}>
          {step.secondaryLabel}
        </Button>
      ) : null}
      {session.patientId ? (
        <Link
          href={photographEditHref(session.patientId, photoId, `/capture/${session.id}`)}
          className={buttonVariants({ size: "lg", variant: "outline", className: "w-full" })}
        >
          Edit this photograph
        </Link>
      ) : null}
      {treatmentHref ? (
        <Link href={treatmentHref} className={buttonVariants({ size: "lg", variant: "outline", className: "w-full" })}>
          Return to treatment
        </Link>
      ) : null}
    </div>
  );
}

function angleChipLabel(name: string, required: boolean, saved: boolean) {
  const parts = [name];
  if (!required) {
    parts.push("optional");
  }
  if (saved) {
    parts.push("saved");
  }
  return parts.join(" · ");
}

function SessionGuidelineBar({
  sessionId,
  currentCode,
  guidelines,
}: {
  sessionId: string;
  currentCode: string;
  guidelines: GuidelineChoice[];
}) {
  const router = useRouter();
  const [code, setCode] = useState(currentCode);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    setCode(currentCode);
  }, [currentCode]);

  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-card p-3 ring-1 ring-foreground/10">
      <Label htmlFor="session-guideline">Guideline for this session</Label>
      <GuidelineSelect id="session-guideline" choices={guidelines} value={code} onChange={setCode} />
      <Button
        type="button"
        size="lg"
        variant="outline"
        disabled={pending || code === currentCode}
        onClick={() => {
          setPending(true);
          setNote(null);
          void setSessionGuidelineAction({ sessionId, protocolCode: code })
            .then((result) => {
              if (result.status === "error") {
                setNote(result.message);
                return;
              }
              router.refresh();
            })
            .catch(() => {
              setNote("The guideline could not be changed.");
            })
            .finally(() => {
              setPending(false);
            });
        }}
      >
        {pending ? "Updating…" : "Use this guideline"}
      </Button>
      {note ? (
        <p className="text-base text-destructive" role="alert">
          {note}
        </p>
      ) : (
        <p className="text-base leading-6 text-muted-foreground">
          Saved photographs stay. Choose no guideline to add pictures that were taken outside a series.
        </p>
      )}
    </div>
  );
}

function SavedGuidance({ session }: { session: CaptureSessionView }) {
  const noted = session.photos.filter((photo) => photo.quality);
  if (noted.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-2" aria-label="Capture guidance">
      <h2 className="text-base font-medium">Guidance for saved photographs</h2>
      <ul className="flex flex-col gap-2">
        {noted.map((photo) => {
          const angle = session.protocol?.angles.find((item) => item.id === photo.angleId);
          return (
            <li key={photo.id} className="flex flex-col gap-2 text-base">
              <span>
                {angle?.name ?? "Photograph"}: {photo.quality?.instruction}
              </span>
              {photo.quality ? (
                <SetupSuggestions status={photo.quality.status} warnings={photo.quality.warnings} />
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
