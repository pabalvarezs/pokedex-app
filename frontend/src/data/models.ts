import manifest from "./modelsManifest.json";

/** Entrada generada por `backend/scripts/convert-models.mjs`. Schema v1. */
export interface ModelEntry {
  id: number;
  slug: string;
  file: string;
  shinyFile: string | null;
  bytes: number;
  sha256: string;
  sourceSha256: string;
  assetUrl: string | null;
  selectedObj: string;
  mtlFound: boolean;
}

/** Schema del manifiesto. */
interface ModelsManifest {
  schemaVersion: number;
  generatedAt: string;
  attribution: string;
  entries: Record<string, ModelEntry>;
}

const typedManifest = manifest as ModelsManifest;
export const modelEntries = typedManifest.entries;

export function getModelEntry(id: number): ModelEntry | undefined {
  return modelEntries[String(id)];
}

/**
 * Resuelve una ruta del manifiesto
 * (p. ej. `models/25-pikachu-abcd1234.glb`) desde la raíz del sitio,
 * igual que los assets de `utils/artwork.ts`.
 * La barra inicial evita rutas relativas como `/pokemon/models/…`.
 */
export function modelUrl(file: string): string {
  return `${import.meta.env.BASE_URL}${file.replace(/^\//, "")}`;
}

/**
 * model-viewer carga el decodificador Meshopt con un `<script>` clásico y
 * espera la variable global `MeshoptDecoder`. La ruta se fija antes de crear
 * el primer elemento, cuando termina la importación diferida de la librería.
 */
export function configureMeshoptDecoder(
  element: { meshoptDecoderLocation?: string } | undefined
): void {
  if (element) {
    element.meshoptDecoderLocation = modelUrl("models/meshopt_decoder.js");
  }
}

/** Comprueba que el manifiesto tenga el schema esperado. */
export function checkManifestSchema(): string | null {
  if (typedManifest.schemaVersion !== 1) {
    return `schemaVersion esperado 1, encontrado ${typedManifest.schemaVersion}`;
  }
  return null;
}

/** Solo la ficha de un ID que tenga modelo ofrece el conmutador 3D. */
export function hasModel3D(id: number | undefined): boolean {
  return id !== undefined && getModelEntry(id) !== undefined;
}