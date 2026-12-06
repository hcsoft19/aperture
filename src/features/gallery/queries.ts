import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { patientSearchTerm } from "@/features/patients/search";
import { groupComparisons, readCardOrder, readEqualAngles } from "@/features/comparisons/group";
import {
  galleryAlignment,
  sourceCredits,
  emptyGalleryFacets,
  GALLERY_PAGE_SIZE,
  type GalleryFacets,
  type GalleryFrame,
  type GalleryPage,
  type GalleryPageInput,
  type GalleryResult,
} from "./models";
import type { Database } from "@/types/database";

export async function listClinicResults(
  organizationId: string,
  input: GalleryPageInput,
): Promise<GalleryPage> {
  const supabase = await createClient();
  const ascending = input.sort === "oldest";
  let query = supabase
    .from("clinic_gallery_entries")
    .select("*", { count: "exact" })
    .eq("organization_id", organizationId)
    .order("created_at", { ascending })
    .order("id", { ascending });
  const search = patientSearchTerm(input.search);
  if (search)
    query = query.or(
      `treatment_name.ilike."%${search}%",patient_name.ilike."%${search}%"`,
    );
  if (input.visibility === "shared") query = query.eq("shared", true);
  if (input.visibility === "private") query = query.eq("shared", false);
  if (input.category) query = query.eq("category", input.category);
  if (input.procedure) query = query.eq("procedure_type", input.procedure);
  if (input.product) query = query.eq("product_name", input.product);
  if (input.bodyArea) query = query.eq("body_area", input.bodyArea);
  if (input.gender) query = query.eq("patient_gender", input.gender);
  if (input.collection === "clinical") query = query.neq("entry_kind", "demo");
  if (input.collection === "demo") query = query.eq("entry_kind", "demo");
  if (input.uploadedFrom)
    query = query.gte("uploaded_at", `${input.uploadedFrom}T00:00:00Z`);
  if (input.uploadedTo)
    query = query.lte("uploaded_at", `${input.uploadedTo}T23:59:59.999999Z`);
  if (input.cursor) {
    const direction = ascending ? "gt" : "lt";
    query = query.or(
      `created_at.${direction}.${input.cursor.createdAt},and(created_at.eq.${input.cursor.createdAt},id.${direction}.${input.cursor.id})`,
    );
  }
  const { data, error, count } = await query.limit(GALLERY_PAGE_SIZE + 1);
  if (error) throw new Error("Could not load the clinic gallery.");
  const rows = data ?? [];
  const page = rows.slice(0, GALLERY_PAGE_SIZE);
  const last = page.at(-1);
  const complete = !input.cursor && rows.length <= GALLERY_PAGE_SIZE;
  const items = await groupGalleryPage(supabase, organizationId, await presentRows(supabase, page), true);
  return {
    items,
    total: complete ? items.length : (count ?? 0),
    nextCursor:
      rows.length > GALLERY_PAGE_SIZE && last?.created_at && last.id
        ? { createdAt: last.created_at, id: last.id }
        : null,
  };
}
export async function getClinicResult(
  organizationId: string,
  resultId: string,
): Promise<GalleryResult | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clinic_gallery_entries")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("id", resultId)
    .maybeSingle();
  if (error) throw new Error("Could not load this result.");
  if (!data) return null;
  const [item] = await groupGalleryPage(supabase, organizationId, await presentRows(supabase, [data]), false);
  return item ?? null;
}
export async function getGalleryFacets(
  organizationId: string,
): Promise<GalleryFacets> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("clinic_gallery_facets", {
    target_org: organizationId,
  });
  if (error) throw new Error("Could not load gallery filters.");
  const parsed = z
    .object({
      categories: z.array(z.string()),
      procedures: z.array(z.string()),
      products: z.array(z.string()),
      bodyAreas: z.array(z.string()),
    })
    .safeParse(data);
  if (!parsed.success) return emptyGalleryFacets;
  return Object.fromEntries(
    Object.entries(parsed.data).map(([key, values]) => [
      key,
      values.sort((a, b) => a.localeCompare(b)),
    ]),
  ) as GalleryFacets;
}

type Row = Database["public"]["Views"]["clinic_gallery_entries"]["Row"];
async function presentRows(
  supabase: Awaited<ReturnType<typeof createClient>>,
  rows: Row[],
): Promise<GalleryResult[]> {
  const paths = [
    ...new Set(
      rows
        .flatMap((row) => [row.before_path, row.after_path])
        .filter((path): path is string => Boolean(path)),
    ),
  ];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage
      .from("clinical-photos")
      .createSignedUrls(paths, 900);
    for (const item of data ?? [])
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  const photoIds = [
    ...new Set(
      rows.flatMap((row) => [row.before_photo_id, row.after_photo_id]).filter((id): id is string => Boolean(id)),
    ),
  ];
  const editedUrls = new Map<string, string>();
  if (photoIds.length) {
    const { data: derivatives } = await supabase
      .from("photo_derivatives")
      .select("photo_id, storage_path, created_at")
      .in("photo_id", photoIds)
      .order("created_at", { ascending: false });
    const latest = new Map<string, string>();
    for (const derivative of derivatives ?? []) {
      if (!latest.has(derivative.photo_id)) latest.set(derivative.photo_id, derivative.storage_path);
    }
    const editedPaths = [...latest.values()];
    if (editedPaths.length) {
      const { data } = await supabase.storage.from("photo-derivatives").createSignedUrls(editedPaths, 900);
      const byPath = new Map((data ?? []).flatMap((item) => (item.path && item.signedUrl ? [[item.path, item.signedUrl] as const] : [])));
      for (const [photoId, storagePath] of latest) {
        const url = byPath.get(storagePath);
        if (url) editedUrls.set(photoId, url);
      }
    }
  }
  return rows.flatMap((row) =>
    row.id && row.created_at && row.before_path
      ? [
          {
            id: row.id,
            createdAt: row.created_at,
            entryKind:
              row.entry_kind === "demo"
                ? "demo"
                : row.entry_kind === "session"
                  ? "session"
                  : "clinical",
            isPlate: row.is_plate ?? false,
            sourceCredits: sourceCredits(row.source_credits),
            patientId: row.patient_id,
            patientName: row.patient_name ?? "Reference example",
            patientGender: row.patient_gender,
            treatmentId: row.treatment_id,
            treatmentName: row.treatment_name ?? "Result",
            bodyArea: row.body_area ?? "",
            category: row.category ?? "",
            procedure: row.procedure_type ?? "",
            product: row.product_name ?? "",
            notes: row.notes,
            uploadedAt: row.uploaded_at,
            shared: row.shared ?? false,
            angleName: row.angle_name ?? "Photograph",
            alignment: galleryAlignment(row.alignment),
            before: {
              photoId: row.before_photo_id,
              url: (row.before_photo_id ? editedUrls.get(row.before_photo_id) : undefined) ?? urls.get(row.before_path) ?? null,
              sessionId: row.before_session_id,
              date: row.before_date ?? row.created_at,
              width: row.before_width,
              height: row.before_height,
            },
            after: {
              photoId: row.after_photo_id,
              url: (row.after_photo_id ? editedUrls.get(row.after_photo_id) : undefined) ?? (row.after_path ? (urls.get(row.after_path) ?? null) : null),
              sessionId: row.after_session_id,
              date: row.after_date ?? row.created_at,
              width: row.after_width,
              height: row.after_height,
            },
          },
        ]
      : [],
  );
}

async function groupGalleryPage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  organizationId: string,
  pageItems: GalleryResult[],
  hideSecondary: boolean,
): Promise<GalleryResult[]> {
  const treatmentIds = [
    ...new Set(
      pageItems.flatMap((item) =>
        item.entryKind === "clinical" && item.treatmentId ? [item.treatmentId] : [],
      ),
    ),
  ];
  if (treatmentIds.length === 0) {
    return pageItems;
  }

  const { data: siblingRows, error } = await supabase
    .from("clinic_gallery_entries")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("entry_kind", "clinical")
    .in("treatment_id", treatmentIds);
  if (error || !siblingRows?.length) {
    return pageItems;
  }

  const siblings = await presentRows(supabase, siblingRows);
  const photoIds = [
    ...new Set(
      siblings.flatMap((item) => [item.before.photoId, item.after.photoId].filter((id): id is string => Boolean(id))),
    ),
  ];
  const photos = photoIds.length
    ? await supabase.from("photos").select("id, session_id, captured_at, created_at").in("id", photoIds)
    : { data: [], error: null };
  if (photos.error) {
    return pageItems;
  }
  const photoById = new Map((photos.data ?? []).map((photo) => [photo.id, photo]));
  const sessionIds = [...new Set((photos.data ?? []).map((photo) => photo.session_id))];
  const sessionPhotos = sessionIds.length
    ? await supabase.from("photos").select("session_id").in("session_id", sessionIds).eq("upload_status", "uploaded")
    : { data: [], error: null };
  if (sessionPhotos.error) {
    return pageItems;
  }
  const counts = new Map<string, number>();
  for (const photo of sessionPhotos.data ?? []) {
    counts.set(photo.session_id, (counts.get(photo.session_id) ?? 0) + 1);
  }

  const alignmentById = new Map(siblingRows.flatMap((row) => (row.id ? [[row.id, row.alignment] as const] : [])));
  const members = siblings.flatMap((item) => {
    const after = item.after.photoId ? photoById.get(item.after.photoId) : undefined;
    if (!item.before.sessionId || !item.after.sessionId) {
      return [];
    }
    return [
      {
        ...item,
        beforeSessionId: item.before.sessionId,
        afterSessionId: item.after.sessionId,
        takenAt: after?.captured_at ?? after?.created_at ?? item.createdAt,
        cardOrder: readCardOrder(alignmentById.get(item.id)),
        equalAngles: readEqualAngles(alignmentById.get(item.id)),
      },
    ];
  });
  const cards = groupComparisons(members, counts);
  const byMember = new Map(cards.flatMap((card) => card.items.map((item) => [item.id, card] as const)));
  const seen = new Set<string>();
  const output: GalleryResult[] = [];

  for (const item of pageItems) {
    const card = byMember.get(item.id);
    if (!card?.grouped) {
      output.push(item);
      continue;
    }
    const frames: GalleryFrame[] = card.items.map((member) => ({
      id: member.id,
      angleName: member.angleName,
      shared: member.shared,
      alignment: member.alignment,
      before: member.before,
      after: member.after,
    }));
    if (!hideSecondary) {
      output.push({ ...item, frames });
      continue;
    }
    if (seen.has(card.id) || item.id !== card.id) {
      continue;
    }
    seen.add(card.id);
    const lead = card.items.find((member) => member.id === card.id) ?? card.items[0];
    output.push({ ...lead, frames });
  }

  return output;
}
