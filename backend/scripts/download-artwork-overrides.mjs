/**
 * Descarga los assets locales declarados en `backend/data/artworkOverrides.json`.
 *
 * Los WebP animados se redimensionan a 256px/12fps con ffmpeg para no vendorizar
 * archivos de 2–4 MB. Las imágenes resultantes se sirven desde `frontend/public`
 * y se registran en `frontend/src/data/artworkOverrides.json` para el resolver.
 *
 * Uso: node backend/scripts/download-artwork-overrides.mjs
 */

import { spawnSync } from "node:child_process";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = path.join(ROOT, "data", "artworkOverrides.json");
const PUBLIC_ROOT = path.join(ROOT, "..", "frontend", "public");
const FRONTEND_MANIFEST = path.join(ROOT, "..", "frontend", "src", "data", "artworkOverrides.json");

const manifest = JSON.parse(await readFile(MANIFEST, "utf8"));

async function download(url, destination) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} al descargar ${url}`);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, Buffer.from(await response.arrayBuffer()));
}

for (const entry of manifest.entries) {
  const target = path.join(PUBLIC_ROOT, entry.file);
  await mkdir(path.dirname(target), { recursive: true });

  if (entry.resize) {
    const temporary = `${target}.original`;
    await download(entry.source, temporary);
    const result = spawnSync(
      "ffmpeg",
      [
        "-y",
        "-loglevel",
        "error",
        "-i",
        temporary,
        "-vf",
        "scale=256:256:flags=lanczos,fps=12",
        "-c:v",
        "libwebp",
        "-quality",
        "65",
        "-loop",
        "0",
        target,
      ],
      { encoding: "utf8" }
    );
    if (result.status !== 0) throw new Error(`ffmpeg falló para ${entry.slug}: ${result.stderr}`);
    await unlink(temporary);
  } else {
    await download(entry.source, target);
  }
  process.stdout.write(`${entry.slug} -> ${entry.file}\n`);
}

await mkdir(path.dirname(FRONTEND_MANIFEST), { recursive: true });
await writeFile(FRONTEND_MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
process.stdout.write(`Escrito ${FRONTEND_MANIFEST}\n`);
