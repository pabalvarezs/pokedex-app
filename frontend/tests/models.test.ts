import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkManifestSchema,
  configureMeshoptDecoder,
  getModelEntry,
  modelUrl,
  modelEntries,
} from "../src/data/models";

describe("manifiesto de modelos 3D (schema v1)", () => {
  it("valida el schema del manifiesto", () => {
    expect(checkManifestSchema()).toBeNull();
  });

  it("resuelve los GLB desde la raíz, no contra la ruta /pokemon/:id", () => {
    const entry = getModelEntry(25);
    expect(entry).toBeDefined();
    const resolved = modelUrl(entry!.file);
    expect(resolved).toMatch(/^\/models\/25-pikachu-/);
    expect(resolved).toMatch(/\.glb$/);
  });

  it("solo ofrece modelo para los IDs del piloto", () => {
    expect(getModelEntry(25)).toBeDefined();
    expect(getModelEntry(1)).toBeUndefined();
  });

  it("cada entrada tiene sha256 hexadecimal de 64 caracteres", () => {
    for (const [id, entry] of Object.entries(modelEntries)) {
      expect(entry.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(entry.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it("cada archivo del manifiesto existe en frontend/public/models/", () => {
    const modelsDir = path.resolve(__dirname, "../public/models");
    for (const [id, entry] of Object.entries(modelEntries)) {
      const filePath = path.resolve(modelsDir, path.basename(entry.file));
      expect(existsSync(filePath), `falta ${entry.file}`).toBe(true);
      if (entry.shinyFile) {
        const shinyPath = path.resolve(modelsDir, path.basename(entry.shinyFile));
        expect(existsSync(shinyPath), `falta ${entry.shinyFile}`).toBe(true);
      }
    }
  });

  it("no hay GLB sin versión (viejos) en public/models/", () => {
    const modelsDir = path.resolve(__dirname, "../public/models");
    const files = readdirSync(modelsDir).filter((f) => f.endsWith(".glb"));
    const hasUnversioned = files.filter(
      (f) => /^\d+\.glb$/.test(f) || /^\d+-shiny\.glb$/.test(f)
    ).length > 0;
    expect(hasUnversioned).toBe(false);
  });

  it("configura el decodificador Meshopt local", () => {
    const element: { meshoptDecoderLocation?: string } = {};
    configureMeshoptDecoder(element);
    expect(element.meshoptDecoderLocation).toBe("/models/meshopt_decoder.js");
    configureMeshoptDecoder(undefined);
  });
});