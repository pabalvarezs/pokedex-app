import type { ClassAttributes, HTMLAttributes } from "react";

/**
 * `@google/model-viewer` registra el elemento personalizado en tiempo de
 * ejecución, pero no augmenta JSX. Este tipado cubre solo los atributos que
 * usa el visor de la ficha, sin importar el paquete (y su grafo de tipos de
 * three.js) en el bundle inicial.
 */
interface ModelViewerAttributes {
  alt: string;
  src?: string;
  poster?: string;
  loading?: "lazy" | "eager" | "auto";
  reveal?: "auto" | "interaction";
  "camera-controls"?: "";
  "auto-rotate"?: "";
  "touch-action"?: string;
  "shadow-intensity"?: string;
  "environment-image"?: string;
  "camera-orbit"?: string;
  "min-camera-orbit"?: string;
  "max-camera-orbit"?: string;
  "interaction-prompt"?: string;
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": ClassAttributes<HTMLElement> &
        HTMLAttributes<HTMLElement> &
        ModelViewerAttributes;
    }
  }
}

export {};
