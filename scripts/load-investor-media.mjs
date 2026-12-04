// Uploads the fictional local portraits into the local Supabase buckets.
// Run after `npx supabase db reset`. Files live in local-photos/investor and are not committed.
import { execSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { createClient } from "@supabase/supabase-js";

const root = path.resolve(import.meta.dirname, "..");
const mediaDir = path.join(root, "local-photos", "investor");

const clinical = [
  ["73000000-0000-4000-8000-000000000001", "lume-lips-before.jpg"],
  ["73000000-0000-4000-8000-000000000002", "lume-lips-after.jpg"],
  ["73000000-0000-4000-8000-000000000003", "lume-peel-before.jpg"],
  ["73000000-0000-4000-8000-000000000004", "lume-peel-after.jpg"],
  ["73000000-0000-4000-8000-000000000011", "nunes-veneers-before.jpg"],
  ["73000000-0000-4000-8000-000000000012", "nunes-veneers-after.jpg"],
  ["73000000-0000-4000-8000-000000000013", "nunes-whiten-before.jpg"],
  ["73000000-0000-4000-8000-000000000014", "nunes-whiten-after.jpg"],
  ["73000000-0000-4000-8000-000000000021", "vale-rhino-before.jpg"],
  ["73000000-0000-4000-8000-000000000022", "vale-rhino-after.jpg"],
  ["73000000-0000-4000-8000-000000000023", "vale-bleph-before.jpg"],
  ["73000000-0000-4000-8000-000000000024", "vale-bleph-after.jpg"],
];

const showcase = [
  ["33333333-3333-4333-8333-333333333333/branding/logo.webp", "lume-logo.webp"],
  ["33333333-3333-4333-8333-333333333333/branding/cover.webp", "lume-cover.webp"],
  ["33333333-3333-4333-8333-333333333333/results/81000000-0000-4000-8000-000000000001/before.webp", "lume-lips-before.webp"],
  ["33333333-3333-4333-8333-333333333333/results/81000000-0000-4000-8000-000000000001/after.webp", "lume-lips-after.webp"],
  ["33333333-3333-4333-8333-333333333333/results/81000000-0000-4000-8000-000000000002/before.webp", "lume-peel-before.webp"],
  ["33333333-3333-4333-8333-333333333333/results/81000000-0000-4000-8000-000000000002/after.webp", "lume-peel-after.webp"],
  ["d0000000-0000-4000-8000-0000000000d1/branding/logo.webp", "nunes-logo.webp"],
  ["d0000000-0000-4000-8000-0000000000d1/branding/cover.webp", "nunes-cover.webp"],
  ["d0000000-0000-4000-8000-0000000000d1/results/81000000-0000-4000-8000-000000000011/before.webp", "nunes-veneers-before.webp"],
  ["d0000000-0000-4000-8000-0000000000d1/results/81000000-0000-4000-8000-000000000011/after.webp", "nunes-veneers-after.webp"],
  ["d0000000-0000-4000-8000-0000000000d1/results/81000000-0000-4000-8000-000000000012/before.webp", "nunes-whiten-before.webp"],
  ["d0000000-0000-4000-8000-0000000000d1/results/81000000-0000-4000-8000-000000000012/after.webp", "nunes-whiten-after.webp"],
  ["e0000000-0000-4000-8000-0000000000e1/branding/logo.webp", "vale-logo.webp"],
  ["e0000000-0000-4000-8000-0000000000e1/branding/cover.webp", "vale-cover.webp"],
  ["e0000000-0000-4000-8000-0000000000e1/results/81000000-0000-4000-8000-000000000021/before.webp", "vale-rhino-before.webp"],
  ["e0000000-0000-4000-8000-0000000000e1/results/81000000-0000-4000-8000-000000000021/after.webp", "vale-rhino-after.webp"],
  ["e0000000-0000-4000-8000-0000000000e1/results/81000000-0000-4000-8000-000000000022/before.webp", "vale-bleph-before.webp"],
  ["e0000000-0000-4000-8000-0000000000e1/results/81000000-0000-4000-8000-000000000022/after.webp", "vale-bleph-after.webp"],
];

function localStatus() {
  const output = execSync("npx supabase status -o env", {
    cwd: root,
    encoding: "utf8",
  });
  const values = {};
  for (const line of output.split("\n")) {
    const separator = line.indexOf("=");
    if (separator === -1) continue;
    const name = line.slice(0, separator);
    const raw = line.slice(separator + 1).trim();
    if (!/^[A-Z0-9_]+$/.test(name)) continue;
    values[name] = raw.replace(/^"|"$/g, "");
  }
  const url = values.API_URL;
  const key = values.SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Local Supabase is not ready. Run npx supabase start first.");
  }
  return { url, key };
}

const { url, key } = localStatus();
const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const photoIds = clinical.map(([id]) => id);
const { data: photos, error: photoError } = await db
  .from("photos")
  .select("id, storage_path")
  .in("id", photoIds);

if (photoError) {
  throw new Error(photoError.message);
}

const paths = new Map((photos ?? []).map((photo) => [photo.id, photo.storage_path]));

for (const [id, fileName] of clinical) {
  const storagePath = paths.get(id);
  if (!storagePath) {
    throw new Error(`Missing photo row ${id}. Reset the local database before loading media.`);
  }
  const bytes = await readFile(path.join(mediaDir, fileName));
  const uploaded = await db.storage.from("clinical-photos").upload(storagePath, bytes, {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (uploaded.error) {
    throw new Error(`${fileName}: ${uploaded.error.message}`);
  }
}

for (const [storagePath, fileName] of showcase) {
  const bytes = await readFile(path.join(mediaDir, fileName));
  const uploaded = await db.storage.from("clinic-showcase").upload(storagePath, bytes, {
    contentType: "image/webp",
    upsert: true,
  });
  if (uploaded.error) {
    throw new Error(`${fileName}: ${uploaded.error.message}`);
  }
}

console.log(`Loaded ${clinical.length} clinical photographs and ${showcase.length} public images.`);
