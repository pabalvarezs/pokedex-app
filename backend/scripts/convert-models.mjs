#!/usr/bin/env node
/**
 * Convierte ZIP de modelos 3D (OBJ + MTL + PNG) en GLB optimizados y genera
 * el manifiesto con nombres versionados y control de calidad.
 *
 * Uso:
 *   node scripts/convert-models.mjs                   # procesa todo
 *   node scripts/convert-models.mjs --batch typesA     # lote con report
 *   node scripts/convert-models.mjs --batch A --limit 10 --resume
 *   node scripts/convert-models.mjs --prune            # limpia entradas huérfanas
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const SOURCE_DIR = path.join(ROOT, "backend", "models", "source");
const TMP_DIR = path.join(ROOT, "backend", "models", ".tmp");
const OUT_DIR = path.join(ROOT, "frontend", "public", "models");
const REPORTS_DIR = path.join(ROOT, "backend", "models", "reports");
const SOURCES_FILE = path.join(ROOT, "backend", "data", "modelSources.json");
const MANIFEST_FILE = path.join(ROOT, "frontend", "src", "data", "modelsManifest.json");

const MAX_BYTES_HARD = 1_500_000;
const WARN_BYTES = 500_000;
const SCHEMA_VERSION = 1;
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

// ── CLI ────────────────────────────────────────────
const flags = parseArgs(process.argv.slice(1));
const BATCH = flags.batch ?? null;
const LIMIT = flags.limit ? Number(flags.limit) : Infinity;
const RESUME = !!flags.resume;
const PRUNE = !!flags.prune;
const BATCH_FILE = BATCH ? path.join(REPORTS_DIR, `${BATCH}.json`) : null;

// ── Helpers de shell ───────────────────────────────
function run(command, args, options = {}) {
  const useShell = process.platform === "win32";
  const quote = (v) => (/[\s"]/.test(v) ? `"${v.replace(/"/g, '\\"')}"` : v);
  const cmd = useShell ? `${quote(command)} ${args.map(quote).join(" ")}` : command;
  const result = spawnSync(cmd, useShell ? [] : args, { ...{ stdio: "inherit", shell: useShell }, ...options });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} falló con código ${result.status}`);
}

function runCapture(command, args) {
  const useShell = process.platform === "win32";
  const quote = (v) => (/[\s"]/.test(v) ? `"${v.replace(/"/g, '\\"')}"` : v);
  const cmd = useShell ? `${quote(command)} ${args.map(quote).join(" ")}` : command;
  const result = spawnSync(cmd, useShell ? [] : args, { stdio: "pipe", shell: useShell });
  if (result.status !== 0) throw new Error(`${command} falló con código ${result.status}`);
  return result.stdout.toString("utf8").trim();
}

// ── IO ──────────────────────────────────────────────
function walk(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full)); else found.push(full);
  }
  return found;
}

function findByExtension(dir, ext) {
  return walk(dir).filter((f) => f.toLowerCase().endsWith(ext)).sort((a, b) => statSync(b).size - statSync(a).size);
}

function basenameKey(value) { return path.basename(value).replace(/^\.[\/\\]/, "").toLowerCase(); }

function fileSha256(file) { return createHash("sha256").update(readFileSync(file)).digest("hex"); }

// ── Materiales ──────────────────────────────────────
function normalizeMaterials(objFile) {
  const objDir = path.dirname(objFile);
  const allFiles = walk(objDir);
  const byBase = new Map(allFiles.map((f) => [basenameKey(f), f]));
  let obj = readFileSync(objFile, "utf8");
  const mtlMatch = obj.match(/^mtllib\s+(.+)$/m);
  if (!mtlMatch) return false;
  const mtlName = path.basename(mtlMatch[1].trim().replace(/["']/g, ""));
  const mtlSource = byBase.get(mtlName.toLowerCase());
  if (!mtlSource) return false;
  const mtlTarget = path.join(objDir, mtlName);
  if (path.resolve(mtlSource) !== path.resolve(mtlTarget)) copyFileSync(mtlSource, mtlTarget);
  obj = obj.replace(/^mtllib\s+.+$/m, `mtllib ${mtlName}`);
  writeFileSync(objFile, obj);
  let mtl = readFileSync(mtlTarget, "utf8");
  // Koraidon declara map_d redundante que forza BLEND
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

// ── Selección de archivos ──────────────────────────
function resolveZip(entry) {
  const exact = path.join(SOURCE_DIR, entry.file);
  if (existsSync(exact)) return exact;
  const marker = `#${String(entry.id).padStart(4, "0")}`;
  const match = readdirSync(SOURCE_DIR).find((n) => n.includes(marker) && n.toLowerCase().endsWith(".zip"));
  return match ? path.join(SOURCE_DIR, match) : null;
}

function selectObj(dir, id, shiny) {
  const pad = String(id).padStart(4, "0");
  const preferred = `pm${pad}_${shiny ? "11" : "00"}_00.obj`;
  const candidates = findByExtension(dir, ".obj").filter((f) => !path.basename(f).toLowerCase().includes("_lod"));
  const exact = candidates.find((f) => path.basename(f).toLowerCase() === preferred.toLowerCase());
  if (exact) return exact;
  if (shiny) return null;
  const battle = candidates.filter((f) => /battle/i.test(f) && !/ride/i.test(f));
  if (battle[0]) return battle[0];
  const nonRide = candidates.filter((f) => !/ride/i.test(f));
  return nonRide[0] ?? candidates[0] ?? null;
}

// ── Control de calidad ─────────────────────────────
function validateGlb(glbFile, id, slug) {
  const warnings = [];
  const errors = [];
  const bytes = statSync(glbFile).size;
  if (bytes > MAX_BYTES_HARD) { errors.push(`tamaño ${(bytes / 1e6).toFixed(2)} MB > ${MAX_BYTES_HARD / 1e6} MB`); }
  if (bytes > WARN_BYTES) warnings.push(`tamaño ${(bytes / 1e6).toFixed(2)} MB > ${WARN_BYTES / 1e6} MB`);
  try {
    const inspect = runCapture(npx, ["--yes", "@gltf-transform/cli@4", "inspect", glbFile]);
    // Extensiones
    const hasMeshopt = /EXT_meshopt_compression/.test(inspect);
    const hasWebp = /EXT_texture_webp/.test(inspect);
    if (!hasMeshopt) errors.push("falta EXT_meshopt_compression");
    if (!hasWebp) errors.push("falta EXT_texture_webp");
    // Materiales BLEND → fallo (deben ser OPAQUE o MASK)
    const blendCount = [...inspect.matchAll(/│\s+\d+\s+│\s+\S+\s+│\s+\d+\s+│\s+\S*\s+│\s+BLEND\s+│/g)].length;
    if (blendCount > 0) errors.push(`${blendCount} material(es) en BLEND`);
    // Extraer resolución de texturas (info: "1024x1024")
    const textureSizes = [...inspect.matchAll(/│\s+\d+\s+│\s+\S+\s+│\s+\S+\s+│\s+\S+\s+│\s+\d+\s+│\s+\S+\s+│\s+\S+\s+│\s+(\d+x\d+)\s+│/g)].map((m) => m[1]);
    for (const t of textureSizes) {
      const [w] = t.split("x").map(Number);
      if (w > 512) warnings.push(`textura ${t} > 512 px`);
    }
  } catch (e) {
    errors.push(`gltf-transform inspect falló: ${e.message}`);
  }
  return { warnings, errors };
}

// ── Conversión ─────────────────────────────────────
function convertEntry(entry, prevManifest) {
  const warnings = [];
  const errors = [];
  const resultBase = { id: entry.id, slug: entry.slug, warnings: [], errors: [], status: "ok" };

  const zipPath = resolveZip(entry);
  if (!zipPath) {
    resultBase.status = "skipped";
    resultBase.errors.push("ZIP no encontrado");
    return resultBase;
  }
  const zipSha = fileSha256(zipPath);

  // Reanudar si el ZIP no cambió y la entrada ya está
  if (RESUME && prevManifest) {
    const prev = prevManifest.entries[String(entry.id)];
    if (prev && prev.sourceSha256 === zipSha) {
      resultBase.status = "skipped";
      resultBase.skippedReason = "ZIP sin cambios";
      return resultBase;
    }
  }

  const workDir = path.join(TMP_DIR, String(entry.id));
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });
  run("python", [path.join(HERE, "extract_zip.py"), zipPath, workDir]);

  const objFile = selectObj(workDir, entry.id, false);
  if (!objFile) {
    resultBase.status = "failed";
    resultBase.errors.push("no se encontró OBJ completo");
    return resultBase;
  }
  const selectedObj = path.basename(objFile);
  const mtlOk = normalizeMaterials(objFile);
  if (!mtlOk) warnings.push("MTL no localizado, conversión sin texturas");

  mkdirSync(OUT_DIR, { recursive: true });

  const convert = (input, output) => {
    const rawGlb = path.join(workDir, `${path.basename(output)}.raw.glb`);
    run(npx, ["--yes", "obj2gltf", "-i", input, "-o", rawGlb, "--doubleSidedMaterial"]);
    run(npx, ["--yes", "@gltf-transform/cli@4", "optimize", rawGlb, output, "--compress", "meshopt", "--texture-compress", "webp"]);
    return statSync(output).size;
  };

  const tmpGlb = path.join(workDir, `${entry.id}.glb`);
  const bytes = convert(objFile, tmpGlb);
  const sha = fileSha256(tmpGlb);
  const hash = sha.slice(0, 8);
  const finalName = `${entry.id}-${entry.slug}-${hash}.glb`;
  const finalGlb = path.join(OUT_DIR, finalName);
  copyFileSync(tmpGlb, finalGlb);

  // QC
  const qc = validateGlb(finalGlb, entry.id, entry.slug);
  warnings.push(...qc.warnings);
  errors.push(...qc.errors);

  let shinyFile = null;
  const shinyObj = selectObj(workDir, entry.id, true);
  if (shinyObj) {
    normalizeMaterials(shinyObj);
    const tmpShiny = path.join(workDir, `${entry.id}-shiny.glb`);
    const sBytes = convert(shinyObj, tmpShiny);
    const sSha = fileSha256(tmpShiny);
    const sHash = sSha.slice(0, 8);
    const sName = `${entry.id}-${entry.slug}-shiny-${sHash}.glb`;
    const finalShiny = path.join(OUT_DIR, sName);
    copyFileSync(tmpShiny, finalShiny);
    const deltaOk = sBytes < bytes * 1.3; // shiny <30% más grande
    if (!deltaOk) warnings.push(`shiny es +${((sBytes - bytes) * 100.0 / bytes).toFixed(0)}% > 30%`);
    if (sBytes > WARN_BYTES) warnings.push(`shiny tamaño ${(sBytes / 1e6).toFixed(2)} MB > ${WARN_BYTES / 1e6} MB`);
    shinyFile = `models/${sName}`;
  }

  resultBase.status = errors.length > 0 ? "failed" : "ok";
  resultBase.obj = finalName;
  resultBase.shinyFile = shinyFile;
  resultBase.bytes = bytes;
  resultBase.sha256 = sha;
  resultBase.sourceSha256 = zipSha;
  resultBase.selectedObj = selectedObj;
  resultBase.mtlFound = mtlOk;
  resultBase.warnings = warnings;
  resultBase.errors = errors;

  console.log(`${errors.length > 0 ? "✗" : "✓"} ${entry.id} ${entry.slug}: ${(bytes / 1e6).toFixed(2)} MB${errors.length > 0 ? " (" + errors.join("; ") + ")" : ""}`);
  return resultBase;
}

// ── Validación de entrada del manifiesto existente ──
function loadManifest() {
  try {
    const raw = readFileSync(MANIFEST_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return { schemaVersion: parsed.schemaVersion ?? 0, attribution: parsed.attribution ?? "", entries: parsed.entries ?? {} };
  } catch { return { schemaVersion: 0, attribution: "", entries: {} }; }
}

// ── Main ────────────────────────────────────────────
function main() {
  const { entries } = JSON.parse(readFileSync(SOURCES_FILE, "utf8"));
  const prevManifest = loadManifest();
  mkdirSync(TMP_DIR, { recursive: true });
  if (BATCH) mkdirSync(REPORTS_DIR, { recursive: true });

  // Filtrar por lote si se especifica
  const filtered = BATCH ? entries.filter((e) => BATCH === "all" || (e.batch ?? "default") === BATCH) : entries;
  const limit = Math.min(LIMIT, filtered.length);
  let processed = 0;

  const results = [];
  for (const entry of filtered) {
    if (processed >= limit) break;
    processed++;
    try {
      const r = convertEntry(entry, prevManifest);
      results.push(r);
    } catch (e) {
      results.push({ id: entry.id, slug: entry.slug, status: "failed", errors: [e.message], warnings: [] });
      console.error(`✗ ${entry.id} ${entry.slug}: ${e.message}`);
    }
  }

  // Fusionar manifiesto: entradas previas + resultados nuevos
  const newEntries = { ...prevManifest.entries };
  for (const r of results) {
    if (r.status === "ok") {
      newEntries[String(r.id)] = {
        id: r.id,
        slug: r.slug,
        file: `models/${r.obj}`,
        shinyFile: r.shinyFile,
        bytes: r.bytes,
        sha256: r.sha256,
        sourceSha256: r.sourceSha256,
        assetUrl: entries.find((e) => e.id === r.id)?.assetUrl ?? null,
        selectedObj: r.selectedObj,
        mtlFound: r.mtlFound,
      };
    }
    // Si falló, no tocamos la entrada previa y se conserva
  }

  // Prune: quitar entradas del manifiesto que ya no están en sources
  if (PRUNE) {
    const activeIds = new Set(entries.map((e) => String(e.id)));
    for (const key of Object.keys(newEntries)) {
      if (!activeIds.includes(key)) delete newEntries[key];
    }
  }

  const manifest = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    attribution: "Modelos: The Models Resource (Pokémon Scarlet / Violet), copyright Nintendo / Game Freak. Uso no comercial con atribución.",
    entries: newEntries,
  };
  writeFileSync(MANIFEST_FILE, `${JSON.stringify(manifest, null, 2)}\n`);

  // Reporte de lote
  if (BATCH_FILE) {
    const report = {
      batch: BATCH,
      generatedAt: manifest.generatedAt,
      results,
      okCount: results.filter((r) => r.status === "ok").length,
      skippedCount: results.filter((r) => r.status === "skipped").length,
      failedCount: results.filter((r) => r.status === "failed").length,
    };
    writeFileSync(BATCH_FILE, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`\nReporte: ${BATCH_FILE}`);
  }

  console.log(`\nManifiesto: ${Object.keys(newEntries).length} entradas, ${results.filter((r) => r.status === "ok").length} nuevas OK, ${results.filter((r) => r.status === "failed").length} fallidas`);
  rmSync(TMP_DIR, { recursive: true, force: true });
}

main();