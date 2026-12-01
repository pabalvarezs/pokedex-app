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

/**
 * Los archivos del manifiesto son rutas de `public/`. Deben resolverse desde
 * la raíz: una ruta relativa se resolvería contra `/pokemon/:id` y el servidor
 * devolvería el HTML del SPA en lugar del GLB.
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

/** Solo la ficha de un ID del piloto ofrece el conmutador 3D. */
export function hasModel3D(id: number | undefined): boolean {
  return id !== undefined && getModelEntry(id) !== undefined;
}
