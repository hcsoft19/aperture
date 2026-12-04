import "server-only";

import {
  SYSTEM_GUIDELINES,
  isGuidelinePose,
  type ClinicGuideline,
  type GuidelineChoice,
} from "@/features/guidelines/model";
import { isUuid } from "@/lib/ids";
import { createClient } from "@/lib/supabase/server";

export async function listGuidelineChoices(organizationId: string): Promise<GuidelineChoice[]> {
  if (!isUuid(organizationId)) {
    return SYSTEM_GUIDELINES.map((item) => ({ ...item, source: "system" as const, archived: false }));
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photography_protocols")
    .select("code, name, organization_id, archived_at, version")
    .or(`organization_id.is.null,organization_id.eq.${organizationId}`)
    .order("version", { ascending: false });

  if (error) {
    throw new Error("Could not load guidelines.");
  }

  const seen = new Set<string>();
  const clinic: GuidelineChoice[] = [];
  for (const row of data ?? []) {
    if (!row.organization_id || seen.has(row.code) || row.archived_at) {
      continue;
    }
    seen.add(row.code);
    clinic.push({
      code: row.code,
      name: row.name,
      source: "clinic",
      archived: false,
    });
  }

  clinic.sort((left, right) => left.name.localeCompare(right.name));
  return [
    ...SYSTEM_GUIDELINES.map((item) => ({ ...item, source: "system" as const, archived: false })),
    ...clinic,
  ];
}

export async function listClinicGuidelines(organizationId: string): Promise<ClinicGuideline[]> {
  if (!isUuid(organizationId)) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photography_protocols")
    .select("id, code, name, archived_at, photography_angles(id, name, instructions, required, pose, sort_order)")
    .eq("organization_id", organizationId)
    .order("name");

  if (error) {
    throw new Error("Could not load guidelines.");
  }

  return (data ?? [])
    .filter((row) => !row.archived_at)
    .map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      steps: (row.photography_angles ?? [])
        .map((angle) => ({
          id: angle.id,
          name: angle.name,
          instructions: angle.instructions,
          required: angle.required,
          pose: isGuidelinePose(angle.pose) ? angle.pose : "front",
          sortOrder: angle.sort_order,
        }))
        .sort((left, right) => left.sortOrder - right.sortOrder),
    }));
}

export async function findAssignableGuideline(organizationId: string, code: string) {
  if (!isUuid(organizationId) || !code) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photography_protocols")
    .select("id, organization_id, archived_at, version")
    .eq("code", code)
    .or(`organization_id.is.null,organization_id.eq.${organizationId}`)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data || data.archived_at) {
    return null;
  }
  if (data.organization_id && data.organization_id !== organizationId) {
    return null;
  }
  return { id: data.id };
}
