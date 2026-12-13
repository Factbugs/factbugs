// Builds the website into _site/:
//  - every picture in images/es and images/en is shrunk to a phone-friendly WebP
//  - js/photos.js is written automatically, so nobody has to edit a list by hand
// GitHub runs this for you on every upload (see .github/workflows/deploy.yml).

import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "_site");
const MAX_SIDE = 2000;   // longest side in pixels
const QUALITY = 82;
const EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".tif", ".tiff", ".avif"]);
const COPY = ["index.html", "fact-bugs-en", "css", "js", ".nojekyll", "CNAME"];

async function exists(p) { try { await fs.access(p); return true; } catch { return false; } }

async function walk(dir) {
  const out = [];
  if (!(await exists(dir))) return out;
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

function slug(name) {
  return name.normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase();
}

await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(OUT, { recursive: true });

for (const item of COPY) {
  if (await exists(path.join(ROOT, item))) {
    await fs.cp(path.join(ROOT, item), path.join(OUT, item), { recursive: true });
  }
}

const photos = [];
const used = new Set();
const files = (await walk(path.join(ROOT, "images"))).sort();
for (const file of files) {
  const ext = path.extname(file).toLowerCase();
  const rel = path.relative(path.join(ROOT, "images"), file);
  if (!EXT.has(ext)) { console.warn(`skipped (not a picture sharp can read): ${rel}`); continue; }
  const top = rel.split(path.sep)[0].toLowerCase();
  const lang = top === "es" || top === "en" ? top : "all";

  let name = slug(rel.replace(/\.[^.]+$/, "")) || "photo";
  while (used.has(name)) name += "-x";
  used.add(name);
  const outRel = `photos/${name}.webp`;
  await fs.mkdir(path.join(OUT, "photos"), { recursive: true });

  try {
    await sharp(file, { animated: false })
      .rotate() // respect phone-camera orientation
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toFile(path.join(OUT, outRel));
    photos.push({ src: outRel, lang, alt: path.basename(file, path.extname(file)).replace(/[_-]+/g, " ") });
    console.log(`ok  ${rel} -> ${outRel}`);
  } catch (err) {
    console.warn(`skipped (could not read): ${rel} — ${err.message}`);
  }
}

await fs.mkdir(path.join(OUT, "js"), { recursive: true });
await fs.writeFile(
  path.join(OUT, "js", "photos.js"),
  "// Made automatically from the images/ folder. Don't edit on the live site.\n" +
  "window.FACTBUGS_PHOTOS = " + JSON.stringify(photos, null, 1) + ";\n"
);
console.log(`\n${photos.length} pictures ready.`);
