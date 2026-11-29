/**
 * Descarga los assets locales declarados en `backend/data/artworkOverrides.json`.
 *
 * Los WebP animados se recortan a la unión de las cajas no transparentes de
 * todos sus frames y se redimensionan a 256px/12fps con ffmpeg para no
 * vendorizar archivos de 2–4 MB. La caja se mide automáticamente cuando el
 * manifest no declara `crop`; declararla hace la generación reproducible.
 * Las imágenes resultantes se sirven desde `frontend/public` y se registran en
 * `frontend/src/data/artworkOverrides.json` para el resolver.
 *
 * Uso: node backend/scripts/download-artwork-overrides.mjs
 */

import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = path.join(ROOT, "data", "artworkOverrides.json");
const PUBLIC_ROOT = path.join(ROOT, "..", "frontend", "public");
const FRONTEND_MANIFEST = path.join(ROOT, "..", "frontend", "src", "data", "artworkOverrides.json");

const manifest = JSON.parse(await readFile(MANIFEST, "utf8"));

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} falló: ${result.stderr || result.stdout}`);
  return result;
}

/** Unión de las cajas `crop=W:H:X:Y` de los frames con píxeles visibles. */
function measureCrop(file) {
  const { stderr } = run("ffmpeg", [
    "-hide_banner",
    "-nostats",
    "-i",
    file,
    "-vf",
    "alphaextract,cropdetect=limit=0.08:round=2",
    "-f",
    "null",
    "-",
  ]);
  const boxes = [...stderr.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)].map((match) => ({
    w: Number(match[1]),
    h: Number(match[2]),
    x: Number(match[3]),
    y: Number(match[4]),
  }));
  if (!boxes.length) throw new Error(`No se pudo medir la caja de ${file}`);

  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map((box) => box.x + box.w)) - x,
    h: Math.max(...boxes.map((box) => box.y + box.h)) - y,
  };
}

async function download(url, destination) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} al descargar ${url}`);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, Buffer.from(await response.arrayBuffer()));
}

const temporaryRoot = await mkdtemp(path.join(tmpdir(), "poledex-artwork-"));
try {
  for (const entry of manifest.entries) {
    const target = path.join(PUBLIC_ROOT, entry.file);
    await mkdir(path.dirname(target), { recursive: true });

    if (entry.resize) {
      const original = path.join(temporaryRoot, `${entry.id}.original.webp`);
      await download(entry.source, original);
      const crop = entry.crop ?? measureCrop(original);
      const filter = [
        `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y}`,
        "scale=205:205:force_original_aspect_ratio=decrease:flags=lanczos",
        "pad=256:256:(ow-iw)/2:(oh-ih)/2:color=0x00000000",
        "fps=12",
      ].join(",");
      run("ffmpeg", [
        "-y",
        "-loglevel",
        "error",
        "-i",
        original,
        "-vf",
        filter,
        "-pix_fmt",
        "rgba",
        "-c:v",
        "libwebp",
        "-quality",
        "65",
        "-loop",
        "0",
        target,
      ]);
      await rm(original, { force: true });
    } else {
      await download(entry.source, target);
    }
    process.stdout.write(`${entry.slug} -> ${entry.file}\n`);
  }
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}

await mkdir(path.dirname(FRONTEND_MANIFEST), { recursive: true });
await writeFile(FRONTEND_MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
process.stdout.write(`Escrito ${FRONTEND_MANIFEST}\n`);
