#!/usr/bin/env node
/**
 * Convierte los ZIP del piloto 3D (OBJ + MTL + PNG de The Models Resource)
 * en GLB optimizado y genera frontend/src/data/modelsManifest.json.
 *
 * Uso: node backend/scripts/convert-models.mjs
 * Requiere: Node 22+, Python 3 y acceso a red para `npx` (obj2gltf, gltf-transform).
 * Los ZIP se colocan manualmente en backend/models/source/ por el bloqueo de
 * Cloudflare del sitio de origen.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const SOURCE_DIR = path.join(ROOT, "backend", "models", "source");
const TMP_DIR = path.join(ROOT, "backend", "models", ".tmp");
const OUT_DIR = path.join(ROOT, "frontend", "public", "models");
const SOURCES_FILE = path.join(ROOT, "backend", "data", "modelSources.json");
const MANIFEST_FILE = path.join(ROOT, "frontend", "src", "data", "modelsManifest.json");

const MAX_BYTES = 1_500_000;
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function run(command, args, options = {}) {
  // En Windows, spawnSync con shell=true no cita los argumentos: las rutas con
  // espacios (los ZIP descargados a mano) llegan partidas. Construimos la
  // línea de comandos citando cada argumento.
  const useShell = process.platform === "win32";
  const quote = (value) => (/[\s"]/.test(value) ? `"${value.replace(/"/g, '\\"')}"` : value);
  const cmd = useShell ? `${quote(command)} ${args.map(quote).join(" ")}` : command;
  const result = spawnSync(cmd, useShell ? [] : args, {
    stdio: "inherit",
    shell: useShell,
    ...options,
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} falló con código ${result.status}`);
  }
}

function walk(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else found.push(full);
  }
  return found;
}

function findByExtension(dir, ext) {
  return walk(dir)
    .filter((file) => file.toLowerCase().endsWith(ext))
    .sort((a, b) => statSync(b).size - statSync(a).size);
}

function basenameKey(value) {
  return path.basename(value).replace(/^\.[\/\\]/, "").toLowerCase();
}

/** Copia MTL/texturas junto al OBJ y reescribe las rutas relativas. */
function normalizeMaterials(objFile) {
  const objDir = path.dirname(objFile);
  const allFiles = walk(objDir);
  const byBase = new Map(allFiles.map((file) => [basenameKey(file), file]));

  let obj = readFileSync(objFile, "utf8");
  const mtlMatch = obj.match(/^mtllib\s+(.+)$/m);
  if (!mtlMatch) return false;

  const mtlName = path.basename(mtlMatch[1].trim().replace(/["']/g, ""));
  const mtlSource = byBase.get(mtlName.toLowerCase());
  if (!mtlSource) return false;

  const mtlTarget = path.join(objDir, mtlName);
  if (path.resolve(mtlSource) !== path.resolve(mtlTarget)) {
    copyFileSync(mtlSource, mtlTarget);
  }
  obj = obj.replace(/^mtllib\s+.+$/m, `mtllib ${mtlName}`);
  writeFileSync(objFile, obj);

  let mtl = readFileSync(mtlTarget, "utf8");
  // Koraidon declara `map_d` apuntando a la misma textura difusa aunque `d 1`.
  // obj2gltf marca el material como BLEND por la sola presencia de `map_d`,
  // sin importar `--checkTransparency`, así que descartamos ese slot redundante.
  mtl = mtl.replace(/^map_d\s+.+$/gm, "");
  mtl = mtl.replace(/^(map_[A-Za-z0-9_]+)\s+(.+)$/gm, (line, slot, rawPath) => {
    const clean = rawPath.trim().replace(/^["']|["']$/g, "");
    const key = basenameKey(clean);
    const texture = byBase.get(key);
    if (!texture) return line;
    const target = path.join(objDir, path.basename(texture));
    if (path.resolve(texture) !== path.resolve(target)) copyFileSync(texture, target);
    return `${slot} ${path.basename(texture)}`;
  });
  writeFileSync(mtlTarget, mtl);
  return true;
}

function resolveZip(entry) {
  const exact = path.join(SOURCE_DIR, entry.file);
  if (existsSync(exact)) return exact;
  // Respaldo: los ZIP bajados a mano suelen llevar el ID como "#0006".
  const marker = `#${String(entry.id).padStart(4, "0")}`;
  const match = readdirSync(SOURCE_DIR).find(
    (name) => name.includes(marker) && name.toLowerCase().endsWith(".zip")
  );
  return match ? path.join(SOURCE_DIR, match) : null;
}

/** Elige el OBJ completo (no LOD) y, si existe, su variante shiny. */
function selectObj(dir, id, shiny) {
  const pad = String(id).padStart(4, "0");
  const preferred = `pm${pad}_${shiny ? "11" : "00"}_00.obj`;
  const candidates = findByExtension(dir, ".obj").filter(
    (file) => !path.basename(file).toLowerCase().includes("_lod")
  );
  const exact = candidates.find(
    (file) => path.basename(file).toLowerCase() === preferred.toLowerCase()
  );
  if (exact) return exact;
  if (shiny) return null;
  // Koraidon/Miraidon traen forma de combate y de montura: queremos la de
  // combate, que es la que muestra la Pokédex.
  const battle = candidates.filter((file) => /battle/i.test(file) && !/ride/i.test(file));
  if (battle[0]) return battle[0];
  const nonRide = candidates.filter((file) => !/ride/i.test(file));
  return nonRide[0] ?? candidates[0] ?? null;
}

function convertEntry(entry) {
  const zipPath = resolveZip(entry);
  if (!zipPath) {
    console.log(`· ${entry.id} ${entry.slug}: sin ZIP, se omite (${entry.file})`);
    return null;
  }

  const workDir = path.join(TMP_DIR, String(entry.id));
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });

  run("python", [path.join(HERE, "extract_zip.py"), zipPath, workDir]);

  const objFile = selectObj(workDir, entry.id, false);
  if (!objFile) {
    console.warn(`· ${entry.id} ${entry.slug}: no contiene OBJ completo, se omite`);
    return null;
  }
  const mtlFound = normalizeMaterials(objFile);
  if (!mtlFound) console.warn(`· ${entry.id} ${entry.slug}: MTL no localizado, se convierte sin texturas`);

  mkdirSync(OUT_DIR, { recursive: true });

  const convert = (input, output) => {
    const rawGlb = path.join(workDir, `${path.basename(output)}.raw.glb`);
    // Sin --checkTransparency: las texturas del juego usan alfa 254/255 solo en
    // bordes antialiasing, y obj2gltf marcaba el cuerpo como BLEND (translúcido),
    // ocultando ojos y lengua. El MTL declara d 1 / Tr 0, así que es opaco.
    run(npx, [
      "--yes",
      "obj2gltf",
      "-i", input,
      "-o", rawGlb,
      "--doubleSidedMaterial",
    ]);
    run(npx, [
      "--yes",
      "@gltf-transform/cli@4",
      "optimize", rawGlb, output,
      "--compress", "meshopt",
      "--texture-compress", "webp",
    ]);
    return statSync(output).size;
  };

  const finalGlb = path.join(OUT_DIR, `${entry.id}.glb`);
  const bytes = convert(objFile, finalGlb);
  if (bytes > MAX_BYTES) {
    console.warn(`· ${entry.id} ${entry.slug}: ${(bytes / 1e6).toFixed(2)} MB supera el objetivo de 1,5 MB`);
  }

  let shinyFile = null;
  const shinyObj = selectObj(workDir, entry.id, true);
  if (shinyObj) {
    normalizeMaterials(shinyObj);
    const shinyGlb = path.join(OUT_DIR, `${entry.id}-shiny.glb`);
    const shinyBytes = convert(shinyObj, shinyGlb);
    shinyFile = `models/${entry.id}-shiny.glb`;
    console.log(`✓ ${entry.id} ${entry.slug} shiny: ${(shinyBytes / 1e6).toFixed(2)} MB`);
  }

  console.log(`✓ ${entry.id} ${entry.slug}: ${(bytes / 1e6).toFixed(2)} MB`);

  return {
    id: entry.id,
    slug: entry.slug,
    file: `models/${entry.id}.glb`,
    shinyFile,
    bytes,
    assetUrl: entry.assetUrl,
  };
}

function main() {
  const { entries } = JSON.parse(readFileSync(SOURCES_FILE, "utf8"));
  mkdirSync(TMP_DIR, { recursive: true });

  const converted = [];
  for (const entry of entries) {
    try {
      const result = convertEntry(entry);
      if (result) converted.push(result);
    } catch (error) {
      console.error(`✗ ${entry.id} ${entry.slug}: ${error.message}`);
    }
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    attribution:
      "Modelos: The Models Resource (Pokémon Scarlet / Violet), copyright Nintendo / Game Freak. Uso no comercial con atribución.",
    entries: Object.fromEntries(converted.map((item) => [String(item.id), item])),
  };
  writeFileSync(MANIFEST_FILE, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`\nManifest actualizado: ${converted.length}/${entries.length} modelos (${MANIFEST_FILE})`);

  rmSync(TMP_DIR, { recursive: true, force: true });
}

main();
