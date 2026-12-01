# ZIPs de origen del piloto 3D

Esta carpeta guarda los ZIP descargados de The Models Resource (categoría
«Pokémon Scarlet / Violet») que alimentan `backend/scripts/convert-models.mjs`.

El sitio bloquea la descarga automatizada con Cloudflare, así que los archivos
se bajan manualmente desde el navegador y se colocan aquí.

## Nombres esperados

`<ID de 4 dígitos>-<slug>.zip`, por ejemplo:

- `0006-charizard.zip`
- `0025-pikachu.zip`
- `0133-eevee.zip`
- `0197-umbreon.zip`
- `1007-koraidon.zip`
- `1008-miraidon.zip`

El script lee solo los cuatro dígitos iniciales para asociar el modelo con el
ID de la Pokédex; el resto del nombre es orientativo.

## Nota legal

Los modelos son material con copyright de Nintendo / Game Freak y están
alojados en The Models Resource. PokeChile es un proyecto **no comercial** y
debe atribuir la fuente y al titular en `README.md`. No redistribuir los ZIP
originales: solo se publican los `.glb` convertidos y optimizados.
