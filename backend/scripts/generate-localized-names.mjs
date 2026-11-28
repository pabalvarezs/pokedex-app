/**
 * Genera el diccionario local de nombres en español e inglés.
 *
 * PokéAPI no expone un filtro por idioma en sus endpoints: los nombres viven en
 * `names[]` de cada recurso. Este script los descarga una sola vez y deja un
 * JSON estático que el backend consulta en memoria, sin peticiones en runtime.
 *
 * Uso: node scripts/generate-localized-names.mjs
 */

import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const BASE = "https://pokeapi.co/api/v2";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "src", "data", "localizedNames.json");
const FRONTEND_OUTPUT = path.join(ROOT, "..", "frontend", "src", "i18n", "localizedNames.json");
const CONCURRENCY = 20;
const LANGUAGES = ["es", "en"];

const RESOURCES = [
  { key: "pokemon", path: "pokemon" },
  { key: "move", path: "move" },
  { key: "ability", path: "ability" },
  { key: "item", path: "item" },
  { key: "type", path: "type" },
  { key: "berry", path: "berry", itemSuffix: "-berry" },
];

async function getJson(url, attempts = 3) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function mapConcurrent(items, worker) {
  let cursor = 0;
  const results = new Array(items.length);
  const runners = Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      try {
        results[index] = await worker(items[index]);
      } catch {
        results[index] = null;
      }
    }
  });
  await Promise.all(runners);
  return results;
}

function pickNames(detail, fallback) {
  const names = {};
  for (const lang of LANGUAGES) {
    const entry = detail?.names?.find((item) => item?.language?.name === lang);
    names[lang] = entry?.name?.trim() || fallback;
  }
  return names;
}

function humanize(slug) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

async function buildResource(resource) {
  const list = await getJson(`${BASE}/${resource.path}?limit=100000&offset=0`);
  const slugs = (list.results ?? [])
    .map((entry) => entry?.name)
    .filter((name) => typeof name === "string" && name);

  process.stdout.write(`${resource.key}: ${slugs.length} recursos\n`);

  const details = await mapConcurrent(slugs, async (slug) => {
    const detail = await getJson(`${BASE}/${resource.path}/${slug}`);
    return pickNames(detail, humanize(slug));
  });

  const names = {};
  let failed = 0;
  slugs.forEach((slug, index) => {
    if (!details[index]) {
      failed += 1;
      return;
    }
    names[slug] = details[index];
  });

  process.stdout.write(`${resource.key}: ${Object.keys(names).length} nombres (${failed} fallos)\n`);
  return { names, failed };
}

const result = {
  generatedAt: new Date().toISOString(),
  source: "PokeAPI",
  languages: LANGUAGES,
  names: {},
};

for (const resource of RESOURCES) {
  const { names } = await buildResource(resource);
  result.names[resource.key] = names;
  if (resource.itemSuffix) {
    // Las bayas no tienen `names`: su nombre está en el objeto asociado.
    const itemNames = result.names.item ?? {};
    const berries = {};
    for (const [slug, value] of Object.entries(names)) {
      berries[slug] = itemNames[`${slug}${resource.itemSuffix}`] ?? value;
    }
    result.names.berry = berries;
  }
}

const contents = `${JSON.stringify(result)}\n`;
await mkdir(path.dirname(OUTPUT), { recursive: true });
await mkdir(path.dirname(FRONTEND_OUTPUT), { recursive: true });
await writeFile(OUTPUT, contents, "utf8");
await writeFile(FRONTEND_OUTPUT, contents, "utf8");
process.stdout.write(`Escrito ${OUTPUT} y ${FRONTEND_OUTPUT}\n`);
