export type TreatmentSessionChoice = {
  id: string;
  sessionType: "baseline" | "follow_up";
  status: "draft" | "completed" | "cancelled";
  protocolId: string | null;
};

export type TreatmentCaptureNext =
  | { kind: "resume-follow-up"; label: string; href: string; note: string }
  | { kind: "start-follow-up"; label: string; href: string; note: string }
  | { kind: "open-follow-up"; label: string; treatmentId: string; note: string }
  | { kind: "continue-baseline"; label: string; href: string; note: string }
  | { kind: "start-baseline"; label: string; href: string; note: string };

export function treatmentCaptureNext(input: {
  treatmentId: string;
  sessions: TreatmentSessionChoice[];
  savedCounts: Record<string, number>;
}): TreatmentCaptureNext {
  const followUpDraft = input.sessions.find(
    (session) => session.sessionType === "follow_up" && session.status === "draft",
  );
  if (followUpDraft) {
    return {
      kind: "resume-follow-up",
      label: "Resume follow-up",
      href: `/capture/${followUpDraft.id}`,
      note: "A follow-up is already open. Photographs in it belong to that later visit.",
    };
  }

  const completedBaseline = input.sessions.some(
    (session) => session.sessionType === "baseline" && session.status === "completed",
  );
  if (completedBaseline) {
    return {
      kind: "start-follow-up",
      label: "Take follow-up photographs",
      href: `/capture?treatment=${input.treatmentId}`,
      note: "The baseline visit is finished. A follow-up is the patient's next visit.",
    };
  }

  const baselineDraft = input.sessions.find(
    (session) => session.sessionType === "baseline" && session.status === "draft",
  );
  const saved = baselineDraft ? (input.savedCounts[baselineDraft.id] ?? 0) : 0;
  if (baselineDraft && baselineDraft.protocolId === null && saved > 0) {
    return {
      kind: "open-follow-up",
      label: "Take follow-up photographs",
      treatmentId: input.treatmentId,
      note: "The saved photographs are this baseline. Starting the follow-up finishes that visit. Add another baseline photograph from the session above when this visit still needs one.",
    };
  }

  if (baselineDraft) {
    return {
      kind: "continue-baseline",
      label: "Continue the baseline",
      href: `/capture/${baselineDraft.id}`,
      note: "Finish this baseline before a follow-up. Photographs still to take are other angles of the same visit.",
    };
  }

  return {
    kind: "start-baseline",
    label: "Take baseline photographs",
    href: `/capture?treatment=${input.treatmentId}`,
    note: "The first session is the baseline. Finish it before a follow-up.",
  };
}

export type SavedVisitStep = {
  title: string;
  detail: string;
  primary: "next-angle" | "finish" | "add-another";
  primaryLabel: string;
  secondaryLabel: string | null;
};

export function savedVisitStep(input: {
  sessionType: "baseline" | "follow_up";
  unguided: boolean;
  remainingAngles: number;
}): SavedVisitStep {
  const visit = input.sessionType === "baseline" ? "baseline" : "follow-up";
  if (input.unguided) {
    return {
      title: `This ${visit} photograph is saved.`,
      detail:
        input.sessionType === "baseline"
          ? "Finish this baseline, then take the follow-up from the treatment when the patient returns. Another photograph here is still this same baseline visit."
          : "Finish this follow-up, then return to the treatment to compare it with the baseline. Another photograph here is still this same follow-up visit.",
      primary: "finish",
      primaryLabel: input.sessionType === "baseline" ? "Finish baseline" : "Finish follow-up",
      secondaryLabel: "Add another photograph",
    };
  }

  if (input.remainingAngles > 0) {
    return {
      title: `This angle is saved in the ${visit}.`,
      detail:
        input.sessionType === "baseline"
          ? "Photograph the remaining angles of this same visit. Finish the baseline before a follow-up. The follow-up is a later session from the treatment."
          : "Photograph the remaining angles of this same follow-up. The baseline photographs stay in the finished baseline session.",
      primary: "next-angle",
      primaryLabel: "Photograph the next angle",
      secondaryLabel: null,
    };
  }

  return {
    title: `The ${visit} angles are saved.`,
    detail:
      input.sessionType === "baseline"
        ? "Finish this baseline. The treatment then offers the follow-up for the patient's next visit."
        : "Finish this follow-up. The treatment can compare it with the baseline.",
    primary: "finish",
    primaryLabel: input.sessionType === "baseline" ? "Finish baseline" : "Finish follow-up",
    secondaryLabel: null,
  };
}

export function referenceForCapture<T extends { angleId: string | null; capturedAt?: string | null }>(input: {
  unguided: boolean;
  angleId: string | null;
  savedCount: number;
  references: T[];
}): T | null {
  if (!input.unguided) {
    return input.references.find((item) => item.angleId === input.angleId) ?? null;
  }
  const ordered = [...input.references].sort((left, right) =>
    (left.capturedAt ?? "").localeCompare(right.capturedAt ?? ""),
  );
  if (ordered.length === 0) {
    return null;
  }
  return ordered[Math.min(Math.max(input.savedCount, 0), ordered.length - 1)] ?? null;
}

export function photographEditHref(patientId: string, photoId: string, returnTo: string) {
  return `/patients/${patientId}/photos/${photoId}/edit?from=${encodeURIComponent(returnTo)}`;
}
