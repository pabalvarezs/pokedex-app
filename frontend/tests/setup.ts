import { configure } from "@testing-library/react";

/**
 * La internacionalización añade diccionarios al bundle de pruebas. Con la suite
 * completa, las búsquedas asíncronas pueden superar el segundo por defecto sin
 * que exista un fallo funcional; se amplía el margen para evitar falsos rojos.
 */
configure({ asyncUtilTimeout: 3000 });
