// Builds fictional studio images for the local investor seed.
// Sources are generated portraits in the agent artifacts folder.
// Output stays in local-photos/, which is gitignored. Do not commit it.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const sourceDir = "/opt/cursor/artifacts/assets";
const outDir = path.join(root, "local-photos", "investor");

const portraits = [
  "lume-lips-before",
  "lume-lips-after",
  "lume-peel-before",
  "lume-peel-after",
  "nunes-veneers-before",
  "nunes-veneers-after",
  "nunes-whiten-before",
  "nunes-whiten-after",
  "vale-rhino-before",
  "vale-rhino-after",
  "vale-bleph-before",
  "vale-bleph-after",
];

const logos = ["lume-logo", "nunes-logo", "vale-logo"];
const covers = ["lume-cover", "nunes-cover", "vale-cover"];

await mkdir(outDir, { recursive: true });

const manifest = {};

for (const name of portraits) {
  const jpeg = await sharp(path.join(sourceDir, `${name}.jpg`))
    .rotate()
    .resize(1200, 1600, { fit: "cover", position: "centre" })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
  const webp = await sharp(jpeg).webp({ quality: 80 }).toBuffer();
  await writeFile(path.join(outDir, `${name}.jpg`), jpeg);
  await writeFile(path.join(outDir, `${name}.webp`), webp);
  manifest[name] = {
    sha256: createHash("sha256").update(jpeg).digest("hex"),
    bytes: jpeg.length,
    width: 1200,
    height: 1600,
    mime: "image/jpeg",
  };
}

for (const name of logos) {
  const webp = await sharp(path.join(sourceDir, `${name}.jpg`))
    .rotate()
    .resize(800, 800, { fit: "cover", position: "centre" })
    .webp({ quality: 82 })
    .toBuffer();
  await writeFile(path.join(outDir, `${name}.webp`), webp);
  manifest[name] = { bytes: webp.length, mime: "image/webp" };
}

for (const name of covers) {
  const webp = await sharp(path.join(sourceDir, `${name}.jpg`))
    .rotate()
    .resize(1600, 900, { fit: "cover", position: "attention" })
    .webp({ quality: 80 })
    .toBuffer();
  await writeFile(path.join(outDir, `${name}.webp`), webp);
  manifest[name] = { bytes: webp.length, mime: "image/webp" };
}

await writeFile(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest, null, 2));
