import manifest from "./modelsManifest.json";

/** Entrada generada por `backend/scripts/convert-models.mjs`. */
export interface ModelEntry {
  id: number;
  slug: string;
  file: string;
  shinyFile: string | null;
  bytes: number;
  assetUrl: string | null;
}

/** El manifiesto está indexado por ID como texto, no por número. */
export const modelEntries = manifest.entries as Record<string, ModelEntry>;

export function getModelEntry(id: number): ModelEntry | undefined {
  return modelEntries[String(id)];
}

/** Solo la ficha de un ID del piloto ofrece el conmutador 3D. */
export function hasModel3D(id: number | undefined): boolean {
  return id !== undefined && getModelEntry(id) !== undefined;
}
