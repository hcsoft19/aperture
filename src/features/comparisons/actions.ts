"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getWorkspace } from "@/features/access/workspace";
import { groupComparisons, readCardOrder, readEqualAngles } from "@/features/comparisons/group";
import type { Json } from "@/types/database";
import { createClient } from "@/lib/supabase/server";

const orderSchema = z.object({
  treatmentId: z.string().uuid(),
  comparisonIds: z.array(z.string().uuid()).min(2).max(30),
});

export async function saveComparisonOrderAction(input: {
  treatmentId: string;
  comparisonIds: string[];
}): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  const parsed = orderSchema.safeParse(input);
  const workspace = await getWorkspace();
  if (
    !parsed.success ||
    workspace?.kind !== "staff" ||
    !workspace.activeMembership ||
    new Set(parsed.data.comparisonIds).size !== parsed.data.comparisonIds.length
  ) {
    return { ok: false, message: "The comparison order could not be saved." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comparisons")
    .select(
      "id, alignment, before:photos!comparisons_before_photo_id_fkey(session_id, captured_at, created_at), after:photos!comparisons_after_photo_id_fkey(session_id, captured_at, created_at), treatments!inner(patients!inner(organization_id))",
    )
    .eq("treatment_id", parsed.data.treatmentId)
    .eq("treatments.patients.organization_id", workspace.activeMembership.organizationId)
    .is("revoked_at", null);

  if (error || !data?.length) {
    return { ok: false, message: "The comparison order could not be saved." };
  }

  const sessionIds = [
    ...new Set(
      data.flatMap((row) => {
        const before = one(row.before);
        const after = one(row.after);
        return [before?.session_id, after?.session_id].filter((id): id is string => Boolean(id));
      }),
    ),
  ];
  const counts = new Map<string, number>();
  if (sessionIds.length > 0) {
    const { data: photos, error: photoError } = await supabase
      .from("photos")
      .select("session_id")
      .in("session_id", sessionIds)
      .eq("upload_status", "uploaded");
    if (photoError) {
      return { ok: false, message: "The comparison order could not be saved." };
    }
    for (const photo of photos ?? []) {
      counts.set(photo.session_id, (counts.get(photo.session_id) ?? 0) + 1);
    }
  }

  const members = data.flatMap((row) => {
    const before = one(row.before);
    const after = one(row.after);
    if (!before?.session_id || !after?.session_id) {
      return [];
    }
    return [
      {
        id: row.id,
        alignment: row.alignment,
        treatmentId: parsed.data.treatmentId,
        beforeSessionId: before.session_id,
        afterSessionId: after.session_id,
        takenAt: after.captured_at ?? after.created_at,
        cardOrder: readCardOrder(row.alignment),
        equalAngles: readEqualAngles(row.alignment),
      },
    ];
  });
  const card = groupComparisons(members, counts).find(
    (entry) =>
      entry.grouped &&
      entry.items.length === parsed.data.comparisonIds.length &&
      entry.items.every((item) => parsed.data.comparisonIds.includes(item.id)),
  );
  if (!card) {
    return { ok: false, message: "The comparison order could not be saved." };
  }

  for (const [index, comparisonId] of parsed.data.comparisonIds.entries()) {
    const current = card.items.find((item) => item.id === comparisonId);
    if (!current) {
      return { ok: false, message: "The comparison order could not be saved." };
    }
    const alignment = alignmentRecord(current.alignment);
    const { error: saveError } = await supabase
      .from("comparisons")
      .update({ alignment: { ...alignment, cardOrder: index } })
      .eq("id", comparisonId)
      .eq("treatment_id", parsed.data.treatmentId);
    if (saveError) {
      return { ok: false, message: "The comparison order could not be saved." };
    }
  }

  revalidatePath("/home");
  revalidatePath("/patients", "layout");
  return { ok: true, message: "Comparison order saved." };
}

function one<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value;
}

function alignmentRecord(value: unknown): Record<string, Json | undefined> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, Json | undefined>;
}
