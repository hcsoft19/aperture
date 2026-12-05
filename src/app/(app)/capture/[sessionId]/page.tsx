import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BackLink } from "@/components/layout/back-link";
import { SessionPhotographs } from "@/features/capture/session-photographs";
import { buttonVariants } from "@/components/ui/button";
import { CaptureWizard } from "@/features/capture/capture-wizard";
import { smartCaptureEnabled } from "@/features/capture/guidance/schema";
import { ComparisonPreview } from "@/features/capture/comparison-preview";
import { getCaptureSession } from "@/features/capture/queries";
import { listGuidelineChoices } from "@/features/guidelines/queries";
import { ChartMessage } from "@/features/patients/chart-message";
import { staffChartContext } from "@/features/patients/access";
import { sessionTypeLabel } from "@/features/patients/labels";
import { isUuid } from "@/lib/ids";

export const metadata: Metadata = {
  title: "Capture session",
};

type CaptureSessionPageProps = {
  params: Promise<{ sessionId: string }>;
};

export default function CaptureSessionPage({
  params,
}: CaptureSessionPageProps) {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">Loading capture…</p>
      }
    >
      <CaptureSessionContent params={params} />
    </Suspense>
  );
}

async function CaptureSessionContent({ params }: CaptureSessionPageProps) {
  const access = await staffChartContext();

  if (!access.ok) {
    return (
      <ChartMessage
        title="Capture session"
        message="The camera is limited to professionals in a clinic."
      />
    );
  }

  const { sessionId } = await params;
  if (!isUuid(sessionId)) {
    return (
      <ChartMessage
        title="Capture session"
        message="This session is not available."
      />
    );
  }

  const [session, guidelines] = await Promise.all([
    getCaptureSession(access.organizationId, sessionId),
    listGuidelineChoices(access.organizationId),
  ]);
  if (!session) {
    return (
      <ChartMessage
        title="Capture session"
        message="This session is not available."
      />
    );
  }

  const treatmentHref =
    session.patientId && session.treatmentId
      ? `/patients/${session.patientId}/treatments/${session.treatmentId}`
      : null;

  return (
    <section className="flex flex-col gap-4">
      <BackLink href={treatmentHref ?? "/capture"}>
        {treatmentHref ? "Treatment" : "Guided capture"}
      </BackLink>
      {session.status === "completed" ? (
        <>
          <h1 className="text-3xl font-medium">
            {sessionTypeLabel(session.sessionType)} photographs
          </h1>
          <p className="text-base leading-7 text-muted-foreground">
            {session.photos.length} saved photographs · {session.treatmentName}
          </p>
          <p className="text-base leading-7 text-muted-foreground">
            {session.sessionType === "baseline"
              ? "This baseline visit is finished. Take the follow-up when the patient returns. That follow-up is a new session."
              : "This follow-up visit is finished. Compare it with the baseline, or return to the treatment."}
          </p>
          <SessionPhotographs
            openPhotographs
            visitLabel={sessionTypeLabel(session.sessionType)}
            patientId={session.patientId}
            returnTo={`/capture/${session.id}`}
            photos={session.photos.map((photo) => ({
              id: photo.id,
              sessionId: session.id,
              angleName:
                session.protocol?.angles.find(
                  (angle) => angle.id === photo.angleId,
                )?.name ?? "Saved photograph",
            }))}
          />
          {session.sessionType === "baseline" && session.treatmentId ? (
            <Link
              href={`/capture?treatment=${session.treatmentId}`}
              className={buttonVariants({ size: "lg", className: "self-start" })}
            >
              Take follow-up photographs
            </Link>
          ) : null}
          {treatmentHref ? (
            <Link
              href={treatmentHref}
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "self-start",
              })}
            >
              Back to treatment
            </Link>
          ) : null}
        </>
      ) : (
        <CaptureWizard
          session={session}
          guidelines={guidelines}
          guidanceEnabled={smartCaptureEnabled(process.env.NEXT_PUBLIC_SMART_CAPTURE) && session.guidanceEnabled}
        />
      )}
      {session.status === "completed" && session.sessionType === "follow_up" ? (
        <ComparisonPreview session={session} />
      ) : null}
    </section>
  );
}
