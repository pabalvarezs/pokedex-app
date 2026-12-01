import { describe, expect, it } from "vitest";
import { configureMeshoptDecoder, getModelEntry, modelUrl } from "../src/data/models";

describe("manifiesto de modelos 3D", () => {
  it("resuelve los GLB desde la raíz, no contra la ruta /pokemon/:id", () => {
    expect(modelUrl("models/25.glb")).toBe("/models/25.glb");
    expect(modelUrl("/models/25.glb")).toBe("/models/25.glb");
  });

  it("solo ofrece modelo para los IDs del piloto", () => {
    expect(getModelEntry(25)?.file).toBe("models/25.glb");
    expect(getModelEntry(1)).toBeUndefined();
  });

  it("configura el decodificador Meshopt local antes de crear el visor", () => {
    const element: { meshoptDecoderLocation?: string } = {};
    configureMeshoptDecoder(element);
    expect(element.meshoptDecoderLocation).toBe("/models/meshopt_decoder.js");

    configureMeshoptDecoder(undefined);
  });
});
