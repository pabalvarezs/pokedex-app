import abilities from "./en.abilities";
import admin from "./en.admin";
import dataCenter from "./en.dataCenter";
import detail from "./en.detail";
import home from "./en.home";
import layout from "./en.layout";

/**
 * Diccionario único de inglés. La clave es el texto español canónico: si una
 * entrada aún no existe, `t()` devuelve el propio español y la UI sigue siendo
 * usable mientras se completan las traducciones.
 */
export const EN_MESSAGES: Record<string, string> = {
  ...layout,
  ...home,
  ...detail,
  ...dataCenter,
  ...admin,
  ...abilities,
};
