/**
 * Genera el diccionario local de nombres en español e inglés.
 *
 * PokéAPI no expone un filtro por idioma en sus endpoints: los nombres viven en
 * `names[]` de cada recurso. Este script los descarga una sola vez y deja un
 * JSON estático que el backend consulta en memoria, sin peticiones en runtime.
 *
 * Uso: node scripts/generate-localized-names.mjs
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const BASE = "https://pokeapi.co/api/v2";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "src", "data", "localizedNames.json");
const FRONTEND_OUTPUT = path.join(ROOT, "..", "frontend", "src", "i18n", "localizedNames.json");
const CONCURRENCY = 20;
const LANGUAGES = ["es", "en"];
const OVERRIDES_PATH = path.join(ROOT, "data", "nameOverrides.json");

/** Nombres curados (fuente: WikiDex) para los que PokéAPI no publica español. */
const overrides = JSON.parse(await readFile(OVERRIDES_PATH, "utf8"));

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

/** Texto oficial en inglés de movimientos y habilidades, cuando existe. */
function pickEffects(detail) {
  const clean = (text) =>
    typeof text === "string" && text.trim()
      ? text.replace(/[\f\n\r]+/g, " ").trim()
      : undefined;
  const pick = (entries, field, lang) => {
    const entry = entries?.find((item) => item?.language?.name === lang);
    return clean(entry?.[field]);
  };
  const effect = (lang) =>
    pick(detail?.effect_entries, "short_effect", lang) ??
    pick(detail?.effect_entries, "effect", lang) ??
    pick(detail?.flavor_text_entries, "flavor_text", lang);
  return { es: effect("es"), en: effect("en") };
}

function humanize(slug) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function idFromUrl(url) {
  const raw = typeof url === "string" ? url.split("/").filter(Boolean).pop() : undefined;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

function pickFormNames(form) {
  const pick = (entries, lang) =>
    entries?.find((item) => item?.language?.name === lang)?.name?.trim();
  for (const entries of [form?.form_names, form?.names]) {
    const es = pick(entries, "es");
    const en = pick(entries, "en");
    if (es || en) return { es, en };
  }
  return {};
}

/** Evita "Charizard Mega-Charizard X" cuando el nombre de forma ya incluye la especie. */
function composeFormName(base, form) {
  if (!form) return base;
  if (!base || form.toLowerCase().includes(base.toLowerCase())) return form;
  return `${base} ${form.toLowerCase()}`;
}

async function buildPokemonNames(slug, detail, speciesCache) {
  const fallback = humanize(slug);
  const speciesId = idFromUrl(detail?.species?.url);
  let speciesNames;
  if (speciesId) {
    if (!speciesCache.has(speciesId)) {
      speciesCache.set(
        speciesId,
        getJson(`${BASE}/pokemon-species/${speciesId}`).then((species) =>
          pickNames(species, humanize(species.name ?? slug))
        )
      );
    }
    speciesNames = await speciesCache.get(speciesId);
  }

  const names = { es: speciesNames?.es ?? fallback, en: speciesNames?.en ?? fallback };
  if (detail?.is_default !== true) {
    const formSlug = detail?.forms?.[0]?.name ?? slug;
    try {
      const form = await getJson(`${BASE}/pokemon-form/${formSlug}`);
      const formNames = pickFormNames(form);
      names.es = composeFormName(names.es, formNames.es);
      names.en = composeFormName(names.en, formNames.en);
    } catch {
      // Algunas variedades antiguas no tienen recurso pokemon-form propio.
    }
  }

  const override = overrides.pokemon?.[slug];
  if (override) {
    names.es = override.es ?? names.es;
    names.en = override.en ?? names.en;
  }
  return names;
}

async function buildResource(resource) {
  const list = await getJson(`${BASE}/${resource.path}?limit=100000&offset=0`);
  const slugs = (list.results ?? [])
    .map((entry) => entry?.name)
    .filter((name) => typeof name === "string" && name);

  process.stdout.write(`${resource.key}: ${slugs.length} recursos\n`);

  const speciesCache = new Map();
  const details = await mapConcurrent(slugs, async (slug) => {
    const detail = await getJson(`${BASE}/${resource.path}/${slug}`);
    const names =
      resource.key === "pokemon"
        ? await buildPokemonNames(slug, detail, speciesCache)
        : pickNames(detail, humanize(slug));
    return { names, effects: pickEffects(detail) };
  });

  const names = {};
  const effects = {};
  let failed = 0;
  slugs.forEach((slug, index) => {
    if (!details[index]) {
      failed += 1;
      return;
    }
    names[slug] = details[index].names;
    if (resource.key === "move" || resource.key === "ability") {
      effects[slug] = details[index].effects;
    }
  });

  process.stdout.write(`${resource.key}: ${Object.keys(names).length} nombres (${failed} fallos)\n`);
  return { names, effects, failed };
}

const result = {
  generatedAt: new Date().toISOString(),
  source: "PokeAPI",
  languages: LANGUAGES,
  names: {},
  effects: {},
};

for (const resource of RESOURCES) {
  const { names, effects } = await buildResource(resource);
  result.names[resource.key] = names;
  if (Object.keys(effects).length > 0) result.effects[resource.key] = effects;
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
