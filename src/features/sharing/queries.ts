import "server-only";

import { readCardOrder, readEqualAngles } from "@/features/comparisons/group";
import { createClient } from "@/lib/supabase/server";

export type ChartInvitation = {
  id: string;
  email: string;
  expiresAt: string;
};

export type TreatmentComparisonSummary = {
  id: string;
  beforeId: string;
  afterId: string;
  angleName: string;
  shared: boolean;
  aligned: boolean;
  beforeSessionId: string;
  afterSessionId: string;
  takenAt: string;
  cardOrder: number | null;
  equalAngles: boolean;
};

export async function getChartLink(patientId: string) {
  const supabase = await createClient();
  const [
    { data: account, error: accountError },
    { data: invitation, error: invitationError },
  ] = await Promise.all([
    supabase
      .from("patient_accounts")
      .select("id")
      .eq("patient_id", patientId)
      .maybeSingle(),
    supabase
      .from("patient_invitations")
      .select("id, email, expires_at")
      .eq("patient_id", patientId)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .maybeSingle(),
  ]);

  if (accountError || invitationError) {
    throw new Error("Could not load the chart link.");
  }

  return {
    linked: Boolean(account),
    invitation: invitation
      ? {
          id: invitation.id,
          email: invitation.email,
          expiresAt: invitation.expires_at,
        }
      : null,
  };
}

export async function listTreatmentComparisons(
  treatmentId: string,
): Promise<TreatmentComparisonSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comparisons")
    .select(
      "id, before_photo_id, after_photo_id, shared_with_patient, revoked_at, alignment, created_at, before:photos!comparisons_before_photo_id_fkey(session_id), after:photos!comparisons_after_photo_id_fkey(session_id, captured_at, created_at, photography_angles(name))",
    )
    .eq("treatment_id", treatmentId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Could not load comparisons.");
  }

  return (data ?? []).map((row) => {
    const photo = one(row.after);
    const angle = photo ? one(photo.photography_angles) : null;
    const before = one(row.before);
    const alignment = row.alignment;
    const aligned = Boolean(
      alignment &&
      typeof alignment === "object" &&
      !Array.isArray(alignment) &&
      "aligned" in alignment &&
      alignment.aligned === true,
    );
    return {
      id: row.id,
      beforeId: row.before_photo_id,
      afterId: row.after_photo_id,
      angleName: angle?.name ?? "Photograph",
      shared: row.shared_with_patient && row.revoked_at === null,
      aligned,
      beforeSessionId: before?.session_id ?? "",
      afterSessionId: photo?.session_id ?? "",
      takenAt: photo?.captured_at ?? photo?.created_at ?? row.created_at,
      cardOrder: readCardOrder(alignment),
      equalAngles: readEqualAngles(alignment),
    };
  });
}

function one<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value;
}
