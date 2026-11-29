/**
 * Mide el encuadre de los WebP animados de Escarlata/Púrpura y genera
 * `frontend/src/data/artworkBounds.json`, consumido por `artworkFit`.
 *
 * Para cada ID se mide la unión de las cajas de píxeles no transparentes de
 * todos los frames y la mediana del fill por frame. Con esos valores se calcula
 * la escala que lleva el frame mediano al 80% del lienzo, limitada por el
 * fill máximo de la unión, y el desplazamiento que centra dicha unión.
 *
 * Uso: node backend/scripts/measure-artwork-bounds.mjs
 * Requiere Node >= 18 (fetch) y ffmpeg/ffprobe en el PATH.
 */

import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "..", "frontend", "src", "data", "artworkBounds.json");
const LOCAL_ROOT = path.join(ROOT, "..", "frontend", "public", "pokemon");
const BASE_URL = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-ix/scarlet-violet";

const TARGET_FILL = 0.8;
const MAX_FILL = 0.92;
const MAX_SCALE = 1.45;
const IDS = [1, 6, 25, 150, 448, 658, 895, 896, 1007, 1008, 10264, 10266, 10268, 10270];
// Estas cuatro formas no tienen WebP remoto equivalente: se mide el archivo
// local ya normalizado por download-artwork-overrides.mjs.
const LOCAL_IDS = new Set([10264, 10266, 10268, 10270]);

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} falló: ${result.stderr || result.stdout}`);
  return result;
}

function probeCanvas(file) {
  const { stdout } = run("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height",
    "-of",
    "json",
    file,
  ]);
  const stream = JSON.parse(stdout).streams?.[0];
  if (!stream?.width || !stream?.height) throw new Error(`No se pudo medir el lienzo de ${file}`);
  return { width: stream.width, height: stream.height };
}

/** Cajas `crop=W:H:X:Y` de los frames con píxeles visibles. */
function measureBoxes(file) {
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
  if (!boxes.length) throw new Error(`No se pudo medir ningún frame de ${file}`);
  return boxes;
}

function unionBox(boxes) {
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map((box) => box.x + box.w)) - x,
    h: Math.max(...boxes.map((box) => box.y + box.h)) - y,
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const round = (value) => Math.round(value * 1000) / 1000;

async function download(url, destination) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} al descargar ${url}`);
  await writeFile(destination, Buffer.from(await response.arrayBuffer()));
}

const temporaryRoot = await mkdtemp(path.join(tmpdir(), "poledex-bounds-"));
const entries = {};
try {
  for (const id of IDS) {
    const file = LOCAL_IDS.has(id)
      ? path.join(LOCAL_ROOT, `${id}.webp`)
      : path.join(temporaryRoot, `${id}.webp`);
    if (!LOCAL_IDS.has(id)) await download(`${BASE_URL}/${id}.webp`, file);

    const canvas = probeCanvas(file);
    const boxes = measureBoxes(file);
    const union = unionBox(boxes);
    const canvasSide = Math.max(canvas.width, canvas.height);
    const unionFill = Math.max(union.w, union.h) / canvasSide;
    const medianFill = median(boxes.map((box) => Math.max(box.w, box.h) / canvasSide));

    const ceiling = Math.max(1, Math.min(MAX_SCALE, MAX_FILL / unionFill));
    const scale = Math.min(Math.max(TARGET_FILL / medianFill, 1), ceiling);
    const ox = (union.x + union.w / 2 - canvas.width / 2) / canvas.width;
    const oy = (union.y + union.h / 2 - canvas.height / 2) / canvas.height;

    entries[String(id)] = {
      normal: {
        scale: round(scale),
        tx: round(-scale * ox * 100),
        ty: round(-scale * oy * 100),
        unionFill: round(unionFill),
        medianFill: round(medianFill),
      },
    };
    process.stdout.write(`${id}: ${JSON.stringify(entries[String(id)].normal)}\n`);
  }
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}

const output = {
  generatedAt: new Date().toISOString(),
  source: "PokeAPI scarlet-violet WebP",
  targetFill: TARGET_FILL,
  maxFill: MAX_FILL,
  entries,
};

await mkdir(path.dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, `${JSON.stringify(output, null, 2)}\n`, "utf8");
process.stdout.write(`Escrito ${OUTPUT}\n`);
