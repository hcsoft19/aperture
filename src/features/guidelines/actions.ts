"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getWorkspace } from "@/features/access/workspace";
import {
  defaultInstruction,
  guidelineDraftSchema,
  isGuidelinePose,
  type GuidelinePose,
} from "@/features/guidelines/model";
import { isUuid } from "@/lib/ids";
import { createClient } from "@/lib/supabase/server";

export type GuidelineActionResult =
  | { status: "saved"; id: string }
  | { status: "removed"; message: string }
  | { status: "error"; message: string };

async function adminClinic() {
  const workspace = await getWorkspace();
  if (!workspace) {
    redirect("/login");
  }
  if (workspace.kind !== "staff" || !workspace.activeMembership) {
    return null;
  }
  if (workspace.activeMembership.role !== "clinic_admin") {
    return { forbidden: true as const };
  }
  return {
    forbidden: false as const,
    organizationId: workspace.activeMembership.organizationId,
    userId: workspace.user.id,
  };
}

export async function saveGuidelineAction(input: unknown): Promise<GuidelineActionResult> {
  const parsed = guidelineDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the guideline and try again.",
    };
  }

  const access = await adminClinic();
  if (!access) {
    return { status: "error", message: "Guidelines are limited to clinic staff." };
  }
  if (access.forbidden) {
    return { status: "error", message: "Only a clinic administrator can edit guidelines." };
  }

  const supabase = await createClient();
  const organizationId = access.organizationId;
  const steps = parsed.data.steps.map((step) => ({
    ...step,
    instructions: step.instructions || defaultInstruction(step),
  }));

  if (parsed.data.id) {
    return updateGuideline(supabase, organizationId, parsed.data.id, parsed.data.name, steps);
  }

  const id = crypto.randomUUID();
  const code = `clinic_${id.replaceAll("-", "")}`;
  const { error } = await supabase.from("photography_protocols").insert({
    id,
    code,
    version: 1,
    name: parsed.data.name,
    organization_id: organizationId,
    created_by: access.userId,
  });
  if (error) {
    return { status: "error", message: "The guideline could not be saved." };
  }

  const { error: angleError } = await supabase.from("photography_angles").insert(
    steps.map((step, index) => ({
      protocol_id: id,
      code: stepCode(),
      name: step.name,
      instructions: step.instructions,
      sort_order: index + 1,
      required: step.required,
      pose: step.pose,
    })),
  );
  if (angleError) {
    await supabase.from("photography_protocols").delete().eq("id", id);
    return { status: "error", message: "The guideline could not be saved." };
  }

  revalidatePath("/clinic/guidelines");
  revalidatePath("/capture");
  return { status: "saved", id };
}

export async function removeGuidelineAction(id: string): Promise<GuidelineActionResult> {
  if (!isUuid(id)) {
    return { status: "error", message: "This guideline is not available." };
  }
  const access = await adminClinic();
  if (!access) {
    return { status: "error", message: "Guidelines are limited to clinic staff." };
  }
  if (access.forbidden) {
    return { status: "error", message: "Only a clinic administrator can remove guidelines." };
  }

  const supabase = await createClient();
  const organizationId = access.organizationId;
  const { data: protocol } = await supabase
    .from("photography_protocols")
    .select("id")
    .eq("id", id)
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (!protocol) {
    return { status: "error", message: "This guideline is not available." };
  }

  const { count } = await supabase
    .from("photo_sessions")
    .select("id", { count: "exact", head: true })
    .eq("protocol_id", id);

  if (count) {
    const { error } = await supabase
      .from("photography_protocols")
      .update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("organization_id", organizationId);
    if (error) {
      return { status: "error", message: "The guideline could not be removed." };
    }
    revalidatePath("/clinic/guidelines");
    revalidatePath("/capture");
    return {
      status: "removed",
      message: "Past sessions still use this guideline. It is hidden from new treatments.",
    };
  }

  const { error: angleError } = await supabase.from("photography_angles").delete().eq("protocol_id", id);
  if (angleError) {
    return { status: "error", message: "The guideline could not be removed." };
  }
  const { error } = await supabase.from("photography_protocols").delete().eq("id", id).eq("organization_id", organizationId);
  if (error) {
    return { status: "error", message: "The guideline could not be removed." };
  }
  revalidatePath("/clinic/guidelines");
  revalidatePath("/capture");
  return { status: "removed", message: "The guideline was removed." };
}

async function updateGuideline(
  supabase: Awaited<ReturnType<typeof createClient>>,
  organizationId: string,
  id: string,
  name: string,
  steps: { id?: string; name: string; instructions: string; required: boolean; pose: GuidelinePose }[],
): Promise<GuidelineActionResult> {
  const { data: protocol } = await supabase
    .from("photography_protocols")
    .select("id, photography_angles(id)")
    .eq("id", id)
    .eq("organization_id", organizationId)
    .is("archived_at", null)
    .maybeSingle();
  if (!protocol) {
    return { status: "error", message: "This guideline is not available." };
  }

  const existing = new Set((protocol.photography_angles ?? []).map((angle) => angle.id));
  const kept = new Set(steps.flatMap((step) => (step.id ? [step.id] : [])));
  for (const stepId of kept) {
    if (!existing.has(stepId)) {
      return { status: "error", message: "This guideline is not available." };
    }
  }

  for (const angleId of existing) {
    if (kept.has(angleId)) {
      continue;
    }
    const { count } = await supabase
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("angle_id", angleId);
    if (count) {
      return {
        status: "error",
        message: "A saved photograph uses one of these steps. Keep that step, or leave it on past sessions.",
      };
    }
  }

  const { error: nameError } = await supabase
    .from("photography_protocols")
    .update({ name, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("organization_id", organizationId);
  if (nameError) {
    return { status: "error", message: "The guideline could not be saved." };
  }

  const existingList = [...existing];
  for (let index = 0; index < existingList.length; index += 1) {
    const angleId = existingList[index];
    if (!angleId) {
      continue;
    }
    const { error } = await supabase
      .from("photography_angles")
      .update({ sort_order: 1000 + index })
      .eq("id", angleId)
      .eq("protocol_id", id);
    if (error) {
      return { status: "error", message: "The guideline could not be saved." };
    }
  }

  for (const angleId of existing) {
    if (kept.has(angleId)) {
      continue;
    }
    const { error } = await supabase.from("photography_angles").delete().eq("id", angleId).eq("protocol_id", id);
    if (error) {
      return { status: "error", message: "The guideline could not be saved." };
    }
  }

  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];
    if (!step) {
      continue;
    }
    const pose = isGuidelinePose(step.pose) ? step.pose : "front";
    if (step.id) {
      const { error } = await supabase
        .from("photography_angles")
        .update({
          name: step.name,
          instructions: step.instructions,
          required: step.required,
          pose,
          sort_order: index + 1,
        })
        .eq("id", step.id)
        .eq("protocol_id", id);
      if (error) {
        return { status: "error", message: "The guideline could not be saved." };
      }
      continue;
    }
    const { error } = await supabase.from("photography_angles").insert({
      protocol_id: id,
      code: stepCode(),
      name: step.name,
      instructions: step.instructions,
      required: step.required,
      pose,
      sort_order: index + 1,
    });
    if (error) {
      return { status: "error", message: "The guideline could not be saved." };
    }
  }

  revalidatePath("/clinic/guidelines");
  revalidatePath("/capture");
  return { status: "saved", id };
}

function stepCode() {
  return `step_${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
}
