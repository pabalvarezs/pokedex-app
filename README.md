# PokeChile

PokeChile es una Pokédex full-stack con estética chilena: busca Pokémon de forma predictiva, filtra por tipo y generación, revisa estadísticas, sprites, gritos y guarda tus favoritos ("regalones") por entrenador. La ficha de cada Pokémon incluye su cadena evolutiva con las condiciones para evolucionar, una ficha aparte con sus Megaevoluciones cuando existen y una sección de Dinamax y Gigamax con sus formas, movimientos exclusivos y el cálculo de PS según el nivel Dinamax. Incluye un favicon original inspirado en una Poké Ball con los colores y la estrella de la bandera de Chile.

## Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, React Router, Axios, Framer Motion (LazyMotion), Sonner, Recharts, Storybook (catálogo de componentes), `@google/model-viewer` (visor 3D diferido)
- **UI y formularios:** clsx + tailwind-merge, react-hook-form + zod (@hookform/resolvers), lucide-react
- **Backend:** Node.js, Express, TypeScript, Prisma, Axios (proxy/caché de PokéAPI)
- **Base de datos:** PostgreSQL 16
- **Infra local:** Docker Compose

## Inicio rápido con Docker

```bash
cp .env.example .env   # opcional: cambia AUTH_SECRET y credenciales
docker compose up --build
```

- Frontend: http://localhost:5173
- API: http://localhost:5000
- Panel de administración: http://localhost:5173/admin

Al iniciar, el backend aplica el esquema y ejecuta el seed, que crea la cuenta administradora si no existe.

## Desarrollo local

Requisitos: Node.js 20+, PostgreSQL 16 (o el contenedor `postgres` de Compose).

```bash
# 1. Base de datos
docker compose up -d postgres

# 2. Backend
cd backend
cp .env.example .env
npm ci
npx prisma generate
npx prisma db push
npm run seed
npm run dev

# 3. Frontend (otra terminal)
cd frontend
cp .env.example .env
npm ci
npm run dev
```

### Variables de entorno

| Variable | Servicio | Descripción |
|---|---|---|
| `DATABASE_URL` | backend | Conexión PostgreSQL |
| `PORT` | backend | Puerto de la API (5000 por defecto) |
| `AUTH_SECRET` | backend | Secreto para firmar tokens HMAC. **Obligatorio en producción** |
| `CORS_ORIGIN` | backend | Origen permitido (`*` por defecto) |
| `APP_URL` | backend | URL pública del frontend para armar el enlace de recuperación (si falta, usa `CORS_ORIGIN`) |
| `PASSWORD_RESET_TTL_MINUTES` | backend | Vigencia del enlace de recuperación (30 por defecto) |
| `RESEND_API_KEY` | backend | API key de Resend para enviar el correo de recuperación (opcional) |
| `EMAIL_FROM` | backend | Remitente verificado en Resend, ej. `PokeChile <no-reply@tudominio.cl>` |
| `VITE_API_URL` | frontend | URL pública de la API |

## Cuenta administradora

| Usuario | Contraseña | Rol |
|---|---|---|
| `pablito` | `pablito2026` | Administrador |

El seed crea esta cuenta solo si no existe. Las contraseñas se guardan hasheadas con scrypt y los tokens están firmados y expiran a los 7 días. Cambia la clave desde el panel de administración antes de publicar.

## Panel de administración

Disponible en `/admin` para cuentas con rol `admin`:

- **Entrenadores:** crear, listar, editar (nombre, rol, avatar, email y contraseña) y eliminar cuentas. No permite eliminar la propia cuenta ni dejar el sitio sin administradores.
- **Regalones:** ver los favoritos de todos los entrenadores y crear, editar o eliminar registros.
- **Recuperaciones:** ver las solicitudes de contraseña vigentes y generar un enlace de un solo uso para entregárselo al entrenador (o enviarlo por correo si tiene email registrado).

Al eliminar un entrenador también se eliminan sus regalones.

## Centro de Datos

Ruta `/centro-datos`, solo para cuentas `admin`; el backend valida el rol en cada petición. Cuatro secciones:

- **Pokémon**: rankings de estadísticas, récords físicos y análisis por tipo/generación. El filtro admite selección múltiple de tipos y generaciones con modos `include`/`exclude` (misma semántica que la portada), además de `Incluir variantes` y `TOP`. El podio de récords destaca al #1; con pocos resultados, el arte y la tipografía crecen y se centran.
- **Tipos**: 18 tarjetas inspiradas en la Poké Ball con generación, cantidad de Pokémon, ataques y clase de daño. La matriz 18×18 usa las reglas vigentes desde la sexta generación (filas = tipo del movimiento, columnas = tipo del Pokémon objetivo). Los popovers muestran las relaciones de efectividad y la lista completa de movimientos, ordenada por potencia y tipo.
- **Objetos**: acordeón vertical por bolsa de PokéAPI (Poké Balls, medicina, bayas, máquinas, combate, correo, clave y varios) con subcategorías oficiales, búsqueda global y paginación de 12 por categoría.
- **Bayas**: catálogo paginado con búsqueda, filtro por grupo y ficha de detalle.

Todas las respuestas de PokéAPI pasan por el proxy del backend (`src/services/pokemon.ts`); el frontend nunca las pide directamente. El Centro de Datos usa **caché en dos niveles**: el dataset completo se guarda en PostgreSQL (`DataCenterSnapshot`, una fila por categoría) y se precarga en memoria al arrancar para responder sin red; al expirar se sirve el snapshot anterior mientras se reconstruye en segundo plano (*stale-while-revalidate*). La reconstrucción se lanza con `POST /api/admin/data-center/:category/refresh` y el cliente hace polling de `/status` cada 2 s. En TanStack Query los datasets usan `staleTime` de 1 h, `gcTime` de 24 h y `keepPreviousData` al paginar o filtrar. Cada etapa tiene su skeleton con movimiento reducido.

## Idiomas

La interfaz y los datos están disponibles en **español e inglés**. El idioma se detecta desde el navegador (`es-CL → es`, `en-US → en`), se puede cambiar en `components/layout/LanguageSwitcher.tsx` (header, presente en todas las secciones) y se guarda en `localStorage` (`pokedex_lang`) para futuras visitas. El valor por defecto es español.

- **Datos de PokéAPI:** el backend elige la variante de `names`, `flavor_text_entries`, `effect_entries` y `genera` según el idioma, con cadena de fallback `idioma → en → es → primera entrada`. No hay llamadas adicionales a la API: los recursos crudos ya se descargan y se cachean.
- **Textos propios:** `t()` en el frontend y `msg()` en el backend traducen etiquetas, botones, errores y frases generadas. Si una clave no está traducida, se muestra el español original.
- **Nombres de listados y búsquedas:** se usan los diccionarios locales `localizedNames.json` (backend y frontend), generados con `node backend/scripts/generate-localized-names.mjs`. Incluyen nombres y descripciones oficiales en inglés de Pokémon, movimientos, habilidades, objetos, bayas y tipos. Para los Pokémon se toma el nombre de `pokemon-species` y, en las variedades, el de `pokemon-form`; el slug humanizado es solo el último recurso.
- **Nombres que la API no publica en español:** las formas de Koraidon y Miraidon se completan desde `backend/data/nameOverrides.json` (fuente WikiDex). El detalle y el procedimiento están en [Caso especial: formas de Koraidon y Miraidon](#caso-especial-formas-de-koraidon-y-miraidon).
- **Imágenes:** cuando no hay artwork oficial ni sprites clásicos, se prueba el sprite WebP de `generation-ix/scarlet-violet`, luego el arte de la especie base (con la leyenda «Arte de la forma base») y finalmente un placeholder compartido. Así fichas como #10270 muestran una imagen real en vez de un icono roto.
- **Proveedor (`src/i18n/`):** además de `t()` y `localizedName()`, expone `localizedEffect()` para descripciones de movimientos y habilidades. Al cambiar idioma actualiza `<html lang>`, sincroniza el runtime y el cliente Axios, e invalida todas las queries de TanStack Query para que no queden respuestas cacheadas en el idioma anterior.
- **Carga del diccionario:** `index.tsx` importa `dictionaries.ts` de forma dinámica en segundo plano y deja los datos en `dictionaryCache.ts`, fuera del chunk inicial. Las traducciones propias viven en `messages/en.*` (`en.ts`, `en.detail.ts`, `en.admin.ts`, `en.dataCenter.ts`, …); si falta una clave se muestra el español original.
- **Descripciones WikiDex propias:** están en `utils/moves.ts` y `utils/abilities.ts`. En inglés se resuelven con `effectFor()`/`translate()` de `i18n/runtime.ts` sobre el diccionario descargado, con fallback al texto en español.
- **Parámetro `?lang=`:** cualquier endpoint acepta `es` o `en`. El interceptor de Axios lo añade **solo a peticiones `GET` y `DELETE`**, y el backend separa por idioma la caché de respuestas localizadas.

### Caso especial: formas de Koraidon y Miraidon

Los Pokémon paradoja #1007 (Koraidon) y #1008 (Miraidon) tienen ocho variedades de modo. `pokemon-species.names[]` sí entrega el nombre base en español, pero el `pokemon-form.form_names` de esas variedades solo publica la entrada en inglés: falta la de `es`. El generador no inventa la traducción y caería en el slug humanizado, así que los nombres en español se mantienen curados en `backend/data/nameOverrides.json` (la clave es el slug de `/pokemon`) y se fusionan al generar los diccionarios.

| Slug | Español | Inglés |
|---|---|---|
| `miraidon-low-power-mode` | Miraidon modo limitado | Miraidon Low-Power Mode |
| `miraidon-drive-mode` | Miraidon modo conducción | Miraidon Drive Mode |
| `miraidon-aquatic-mode` | Miraidon modo flote | Miraidon Aquatic Mode |
| `miraidon-glide-mode` | Miraidon modo planeo | Miraidon Glide Mode |
| `koraidon-limited-build` | Koraidon fisonomía limitada | Koraidon Limited Build |
| `koraidon-sprinting-build` | Koraidon fisonomía carrera | Koraidon Sprinting Build |
| `koraidon-swimming-build` | Koraidon fisonomía nado | Koraidon Swimming Build |
| `koraidon-gliding-build` | Koraidon fisonomía planeo | Koraidon Gliding Build |

**Añadir o corregir un nombre:**

1. Editar `backend/data/nameOverrides.json` con una entrada por slug y sus campos `es` y `en` (sin alterar las demás).
2. Regenerar con `node backend/scripts/generate-localized-names.mjs`.
3. Verificar `backend/src/data/localizedNames.json` y `frontend/src/i18n/localizedNames.json`: ambos deben contener el slug con los dos idiomas.
4. Ejecutar los tests de backend y frontend (`npm test` en cada carpeta).

**Dónde se consume:** en el backend, `localizedName()` y `localizedNameOr()` de `backend/src/services/i18n.ts` leen el diccionario generado con fallback `idioma → en → es`; en el frontend lo hace `useLanguage().localizedName("pokemon", slug, fallback)` desde `frontend/src/i18n/`. En la ficha, los textos propios de cada variante se resuelven con `VARIANT_METADATA` (campo `displayName`, pasado por `t()`) y su contraparte inglesa en `EN_VARIANT_MESSAGES`, ambos en `backend/src/services/variants.ts`.

**Fuente:** [WikiDex/Miraidon](https://www.wikidex.net/wiki/Miraidon) y [WikiDex/Koraidon](https://www.wikidex.net/wiki/Koraidon). La consulta a WikiDex es manual y solo ocurre al documentar el override: **la aplicación nunca consulta la web en tiempo de ejecución**, solo lee los JSON generados.

## Imágenes y animación

### Resolución de imágenes

Todas las imágenes de Pokémon pasan por el resolvedor `frontend/src/utils/artwork.ts` (`artworkCandidates()`) y el componente `PokemonArtwork`. Las URLs se deduplican y, con `shiny`, cada par intenta primero la variante shiny y cae a la normal si no existe. La cascada real es:

1. **Asset local** (`public/pokemon/`) para las formas que antes fallaban: #10264, #10266, #10268, #10270 y el arte base de #1007/#1008.
2. **Animación:** con `animate=true`, el GIF ligero de Showdown/Smogon (`ani/{slug}.gif` o `other.showdown`) en `mode="thumbnail"`, o el WebP de Escarlata/Púrpura en la ficha/lightbox (salvo que ya exista un asset local animado, que tiene prioridad).
3. **Arte oficial** `official-artwork` PNG (475×475, ~100 % de cobertura) como base estática universal.
4. `front_default` (front-sprite).
5. HOME (`other.home`).
6. Showdown estático (`other.showdown`).
7. **WebP animado de Escarlata/Púrpura** (512 px, 0,4–4 MB) como último recurso cuando no se pidió animación y no es miniatura: nunca se carga en listados ni se inventa por ID.
8. `providedArtwork` (arte ya resuelto por otra capa, como la familia de variantes o una preview).
9. **Arte de la especie base** (copia local o remota, con la leyenda «Arte de la forma base»).
10. **Por ID** (`official-artwork/{id}.png` y `{id}.png`) solo para tarjetas y sugerencias que no traen `sprites`. Si nada funciona, queda el `NoImagePlaceholder` compartido.

### Animación por defecto

`hasAnimation()` decide si el Pokémon tiene animación **mostrable**: cuenta el WebP real de Escarlata/Púrpura presente en la ficha o un asset local marcado como animado en el manifest. Los GIF antiguos de Showdown/generación V no cuentan (aunque existan), para no ofrecer una animación que el botón no puede mostrar. Con animación, la ficha la muestra **por defecto** y el botón alterna a «Ver arte estático»; si no la hay (#16, por ejemplo), el botón no aparece. Con `prefers-reduced-motion` el estado inicial es estático, pero el usuario puede activarla explícitamente. El GIF de Showdown sí está disponible en el resolvedor para `mode="thumbnail"` con `animate=true`, pero hoy ningún llamador de miniatura pasa `animate`, así que no se usa en listados.

### Hero circular y MagicRings

El marco del hero mantiene el layout de **dos columnas** (imagen a la izquierda, «Entrá de la Pokédex» y datos a la derecha) con columnas **6/6** en escritorio y un máximo de **432 px** para la imagen (antes 360 px, un 20 % más). El círculo es `rounded-full`, sin borde ni sombra, y comparte centro con la imagen y los anillos; su fondo radial claro se disuelve antes del perímetro y no añade trazo propio.

El fondo del marco usa [MagicRings de React Bits](https://reactbits.dev/), traído con `npx shadcn@latest add @react-bits/MagicRings-JS-CSS` (`frontend/src/components/MagicRings.jsx` + `.css`). shadcn se usa **solo como cliente de registro** (`frontend/components.json`, registry `@react-bits`): no hay componentes Radix ni `vaul`. El componente dibuja en WebGL2 anillos concéntricos que siguen la **identidad del tipo principal** del Pokémon: `color={getTypeBadge(data.types[0]).accent}` y `colorTwo={getBadgeBgColor(data.types[0])}`. Ya no hay colores fijos de marca ni acento en un borde (el marco no lo tiene). La configuración `halo` de la documentación oficial se aplica a mano: `motion="breathe"`, `ringCount={5}`, `lineThickness={1.5}`, `glow={0.6}` y `taper={1.25}`, adaptado a la paleta del sitio. En la ficha se usa con `motion="breathe"`, `ringCount={5}`, `speed={1}`, `lineThickness={1.5}`, `glow={0.6}`, `hoverScale={1.2}`, `clickBurst`, `baseRadius={0.35}`, `radiusStep={0.1}`, `expansion={0.1}`, `taper={1.25}`, `rotation={0}`, `spin={0}`, `tilt={0}`, `dispersion={0}`, `grain={0}`, `opacity={1}`, `followMouse={true}`, `mouseInfluence={0.1}`, `hoverIntensity={1}`, `parallax={0.05}`, `intro={false}` y `theme="light"`. El contenedor es `absolute inset-0` dentro del marco `aspect-square max-w-[432px]` y `pointer-events-none` para no interceptar el clic que abre el lightbox. Sin WebGL2 el canvas queda vacío y no se escribe nada en consola. El canvas es decorativo (`aria-hidden`) y respeta `prefers-reduced-motion`. El antiguo tooltip «Ver en grande» se eliminó: el propio círculo es el botón que abre el lightbox, con un retardo de 450 ms para apreciar el `clickBurst` (con movimiento reducido se abre de inmediato).

### Tamaño percibido y normalización

Los WebP de Escarlata/Púrpura tienen un lienzo fijo (512 px; 256 px en los locales), pero el Pokémon ocupa un porcentaje distinto del cuadrado y además varía entre frames (por ejemplo Charizard iba del 45 % al 71 %). Para uniformarlo sin vendorizar los ~1000 WebP remotos, `backend/scripts/measure-artwork-bounds.mjs` mide la unión de cajas con alpha y genera `frontend/src/data/artworkBounds.json` con `scale`, `translate` y relleno por ID. El hero aplica ese `fit` como `transform` estático; el objetivo es una **mediana de relleno del 80–90 % del lado mayor**, con techo del 92 % para que ningún frame de ataque se corte. La fórmula es `k = clamp(0,80 / rellenoMediano, 1,0, min(1,45, 0,92 / rellenoUnión))`, con centrado de la caja unión. Los 4 assets locales se normalizan de forma definitiva en el script de descarga (`crop → scale=205 → pad=256 → fps=12`), por lo que ya nacen cerca del 80 %. El resto de imágenes del sitio (miniaturas, galería, lightbox, Megas, Dynamax, favoritos) no reciben `fit`.

### Carga y renderizado

La imagen del hero usa `priority` → `loading="eager"`; el resto de imágenes usan `loading="lazy"`, `decoding="async"` y contenedores `aspect-square` para evitar desplazamientos de layout. El skeleton del marco se mantiene hasta que `img.decode()` confirma que hay un frame pintado (incluido el WebP animado); si `decode()` falla o no está disponible se usa `load`/`complete` como respaldo, y un `onError` reinicia la señal al probar el siguiente candidato.

### Assets locales y mantenimiento

Las URLs y su procedencia están en `backend/data/artworkOverrides.json`. Para añadir o actualizar una imagen: editar ese archivo, ejecutar `node backend/scripts/download-artwork-overrides.mjs` (requiere `ffmpeg` para reducir los WebP animados a 256 px/12 fps), verificar `frontend/public/pokemon/` y `frontend/src/data/artworkOverrides.json`, y ejecutar los tests. No se consulta ninguna web en tiempo de ejecución. `frontend/nginx.conf` sirve `public/pokemon/` con caché de un año (incluido `.webp`) y devuelve 404 para rutas de imagen inexistentes, de modo que `onError` pueda avanzar al siguiente candidato en vez de recibir el `index.html` del SPA.

### Fuentes y licencias

Los sprites viven en el repo de [PokeAPI](https://github.com/PokeAPI/sprites) (CC0) y las animaciones son obra de [Smogon/Showdown](https://play.pokemonshowdown.com). WikiDex tiene imágenes bajo *fair use* con URLs que incluyen hash y timestamp de revisión (cambian al actualizarse) y su hosting depende de una sola persona; Pokéos usa una API propia, sufijos `(DLC1)/(DLC2)` y normalización Unicode no determinista. Ninguna de las dos es fiable como fallback automático, por lo que no se consultan en runtime. Crédito: sprites © Nintendo/Game Freak/Creatures vía PokeAPI; animaciones por Smogon.

## Modelos 3D (piloto)

La ficha puede mostrar un modelo 3D interactivo en el mismo marco circular del hero, junto al arte 2D. Es un **piloto**: solo están disponibles los IDs **6 (Charizard), 25 (Pikachu), 133 (Eevee), 197 (Umbreon), 1007 (Koraidon) y 1008 (Miraidon)**. El resto de la Pokédex sigue igual que antes.

### Cobertura y tamaños

| ID | Pokémon | Archivo | Tamaño |
|---|---|---|---|
| 6 | Charizard | `6.glb` | 124 KB |
| 25 | Pikachu | `25.glb` | 218 KB |
| 25 | Pikachu shiny | `25-shiny.glb` | 238 KB |
| 133 | Eevee | `133.glb` | 89 KB |
| 197 | Umbreon | `197.glb` | 135 KB |
| 1007 | Koraidon | `1007.glb` | 228 KB |
| 1008 | Miraidon | `1008.glb` | 187 KB |

Los GLB usan **meshopt** (`EXT_meshopt_compression`) y texturas **WebP** (`EXT_texture_webp`), con un rango de 89–238 KB y **sin animaciones**. Se sirven desde `frontend/public/models/`; `nginx.conf` sirve `/models/` con `try_files $uri =404` y caché de un año para `.glb`, de modo que un archivo ausente devuelve 404 y dispare el fallback.

### Pipeline de generación

Las fuentes curadas están en `backend/data/modelSources.json` y las notas de preparación en `backend/models/source/README.md`. El script `backend/scripts/convert-models.mjs` (con `backend/scripts/extract_zip.py` para descomprimir el ZIP de origen) genera los GLB optimizados, el manifiesto `frontend/src/data/modelsManifest.json` —claveado por ID con `id`, `slug`, `file`, `shinyFile`, `bytes` y `assetUrl`— y los archivos de `frontend/public/models/`. Para regenerarlo:

```bash
cd backend
npm run convert-models
```

Los materiales se generan **opacos** (`alphaMode: OPAQUE`): el script no pasa `--checkTransparency` porque las texturas del juego usan alfa 254/255 solo en bordes de antialiasing, no como transparencia real. Con ese flag `obj2gltf` marcaba el cuerpo de Pikachu como `BLEND` y la lengua y los ojos quedaban invisibles, pese a que el MTL declara `d 1` / `Tr 0`. El script también descarta el slot `map_d`, que en Koraidon (#1007) apunta a la misma textura difusa y por sí solo fuerza `BLEND`.

No hay consultas a fuentes externas en tiempo de ejecución: el frontend solo lee el manifiesto y los archivos locales.

### Uso en la ficha

Junto a los controles de shiny y grito aparece «Ver modelo 3D» / «Volver al arte» **solo si el ID está en el manifiesto**; el estado se reinicia al navegar a otro Pokémon. En modo 3D:

- El marco conserva el mismo círculo y tamaño (hasta 432 px y `--type-accent` del tipo principal), pero es un `<div>`: **no se abre el lightbox** al pulsarlo.
- **No se monta `MagicRings`**: evitar dos contextos WebGL2 simultáneos produjo `context lost` en Firefox. El botón de animación tampoco aplica al GLB y se oculta; el de shiny sí se propaga al visor.
- `PokemonModel3D` importa `@google/model-viewer` de forma **diferida** en un `useEffect`: el JS del visor (~1,07 MB; 300 KB gzip) queda en un chunk aparte y no entra en el bundle inicial. Activa `camera-controls`, `touch-action="pan-y"`, `shadow-intensity`, `environment-image="neutral"` y `loading="lazy"`, con órbita limitada, texto alternativo localizable y **sin AR**. El arte 2D de la ficha sirve de póster mientras carga; no se usa `reveal="interaction"` porque el usuario ya pidió la vista 3D al pulsar el botón. Con `prefers-reduced-motion` se omite `auto-rotate`.

Las rutas del manifiesto se resuelven con `import.meta.env.BASE_URL` (igual que los assets de `utils/artwork.ts`): una ruta relativa se resolvería contra `/pokemon/:id` y el navegador recibiría el HTML del SPA en vez del GLB. Los archivos usan `EXT_meshopt_compression`, así que se configura `meshoptDecoderLocation` con el decodificador local `public/models/meshopt_decoder.js` (MIT, meshoptimizer vía three.js) **antes** de crear el primer `<model-viewer>`; así no dependemos de un CDN.

Mientras carga se muestra el skeleton «Cargando modelo 3D…»; si falla el GLB o la librería se muestra «No se pudo cargar el modelo 3D» sobre el arte 2D. Si el ID no está en el manifiesto, el componente muestra directamente el arte 2D y avisa a la ficha para volver al modo arte: nunca queda un visor roto.

### Atribución y límites

Los modelos proceden de [The Models Resource](https://models.spriters-resource.com/) (Pokémon Escarlata/Púrpura), copyright Nintendo / Game Freak, con **uso no comercial y atribución**; el crédito y los enlaces por asset están en el manifiesto. El proyecto se rige por la licencia [PolyForm Noncommercial 1.0.0](LICENSE).

Límite conocido del piloto: **no hay animaciones** en los GLB y solo **Pikachu (#25)** tiene un archivo shiny separado; en los demás IDs el botón shiny sigue cambiando el arte 2D, pero el visor usa el GLB normal.

**Los ojos de los modelos aparecen sin pupila**, porque el juego original almacena ese detalle en canales de luminancia (`lym`) que el formato glTF no soporta. Es una limitación del formato de intercambio, no un error del pipeline. Para recuperar los detalles haría falta editar manualmente las texturas de albedo de cada modelo o migrar a un visor con shader propio (R3F + Motion). Queda como mejora futura.

## Navegación en la ficha

El banner degradado de `/pokemon/:id` centra toda la identidad: la etiqueta compacta `Pokédex #NNN`, el nombre como elemento dominante (`.detail-hero-title`, 42–52 px en escritorio y adaptativo) y la generación/región como información secundaria; los badges de los tipos van **debajo de la generación**, centrados y con salto de línea (`TypeBadge size="md"`), para no solaparse con los botones. El padding lateral se amplía (`px-20`, `sm:px-28`, `lg:px-32`) para dejar hueco a la navegación. Lleva, pegados a sus bordes y sin texto, los enlaces al Pokémon anterior y siguiente por **número de especie (1–1025)**, con los iconos Poké Ball personalizados (`DexNavigationIcons.tsx`). Los enlaces son botones **sin caja**: solo el SVG transparente, sin borde ni fondo, con animación al hover (escala del enlace, flecha que se desplaza, núcleo que crece y anillo que gira); el área de cada botón mide 92 px en escritorio, 61 px en móvil/tablet y 54 px por debajo de 380 px (SVG de 72/48/41 px), y el foco tiene un contorno cian (`#00E5FF`) accesible. La navegación es un `<nav>` con `aria-label` traducido («Navegación entre Pokémon») y cada enlace lleva el suyo («Pokémon anterior»/«Pokémon siguiente»); los SVG son `aria-hidden`. En los extremos el `href` sigue apuntando a `/pokemon/0` o `/pokemon/1026`, pero el enlace lleva `aria-disabled="true"`, `tabIndex=-1` y `preventDefault()` en el click, así que no se navega a IDs inexistentes. La ruta canónica es siempre `/pokemon/:id`, incluso cuando se llegó desde `/search/:name`.

## Movimientos destacados

Los movimientos destacados ocupan una fila propia y completa debajo de la cuadrícula de la ficha.

### Agrupación y orden

El panel tiene tres bloques —**Mejores ataques** (`#DC0A2D`), **Ataques de spam** (`#F59E0B`) y **Cambios de estado** (`#8B5CF6`)— con contador `(N)` en la cabecera. El criterio de agrupación es: el estado tiene prioridad; spam = `!isStab && !isStatus && PP >= 10`; el resto (incluidos los movimientos sin datos) va a «Mejores ataques». Cada bloque se ordena por potencia descendente (nulos al final), luego PP descendente y por último nombre (`localeCompare("es")`). Cada bloque es un `<details>` colapsable controlado por `openGroups`, con `<summary>` que conserva punto de color, título, contador y subtítulo. Por defecto solo «Mejores ataques» está abierto; un botón global «Colapsar todo» / «Desplegar todo» en la cabecera alterna los tres bloques.

### Tarjetas y gráficos

Cada bloque es un `flex-wrap` centrado con **tarjetas de ancho fijo** (100 % hasta 300 px en móvil, 260 px en modo barras y 200 px en modo anillos desde tablet) y una leyenda decorativa de clases etiquetada como **«Categoría de ataque»** (con un botón de información que aclara que es la clase del movimiento, no el tipo Pokémon; los chips llevan iconos de espada/destello/varita). Un botón con `aria-pressed` alterna el gráfico entre **barras** (por defecto) y **anillos de progreso radial** con las mismas escalas. En modo anillos las tarjetas se comprimen y centran (anillos de 40 px) y caben más por fila; las filas van centradas y la tarjeta huérfana **conserva su ancho fijo** (no se expande, para no distorsionar la lectura de los gráficos). El nombre del movimiento es el texto con más peso (`text-[15px] sm:text-base`, `font-extrabold`, hasta 2 líneas); el resto de la tarjeta se mantiene discreto. Cada tarjeta muestra nombre, badge del tipo con icono y color oficial (`TypeBadge size="sm"`, igual que las etiquetas del header), chip de clase y métricas de **potencia** (naranja para físico, azul para especial), **precisión** (teal, siempre sobre 100) y **PP** (gris); los movimientos de estado **no muestran sección de potencia** en ninguna visualización, pero conservan precisión y PP (20 de 271 tienen precisión real <100 y 196 son `null`). Cada etiqueta de métrica abre un popover que explica qué representa. Los gráficos son decorativos (`aria-hidden`) y los valores numéricos son texto real con etiquetas `sr-only`. Las barras son gruesas; `align-items: stretch` iguala la altura de las tarjetas de una misma fila. El nombre abre el popover compacto compartido con `MoveChip`/`MoveDetails` (solo nombre, descripción y fuente): se muestra al hover o foco, se cierra con Escape y asocia el panel al disparador mediante `aria-describedby`, para no repetir los datos ya visibles en la tarjeta.

### Escalas y porcentajes

Las escalas de los gráficos son **relativas al Pokémon**, sin suelos fijos (antes 120 de potencia y 40 de PP): `maxPower = Math.max(1, ...potencias reales)` y `maxPp = Math.max(1, ...PP reales)`, de modo que el 100 % es exactamente el movimiento más fuerte o con más PP de la ficha. La precisión siempre se mide sobre 100. El porcentaje es `min(100, max(0, valor / max * 100))`, sin redondear, y un valor `null` se muestra como «—» con la barra al 0 %. Ejemplo real: #895 Regidrago tiene un máximo de 30 PP → 5 PP = 16,7 %, 25 PP = 83,3 % y 30 PP = 100 % (con el suelo anterior, 30 PP se dibujaba al 75 %); con potencia, 100 sobre un máximo de 100 ahora dibuja 100 % (antes 83,3 %). Los movimientos de estado pueden fallar pese a no hacer daño directo: `dark-void` 50 %, `hypnosis` 60 %, `sing`/`supersonic` 55 %, `toxic` 90 % y `will-o-wisp` 85 %, entre otros. El alias `vice-grip` se corrigió a `vise-grip` para que «Agarre» resuelva sus métricas en #895.

## API

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/health` | Estado del servicio |
| `POST` | `/api/auth/login` | Devuelve usuario y token firmado |
| `POST` | `/api/auth/forgot-password` | Solicita enlace de recuperación (`{ username }`) |
| `POST` | `/api/auth/reset-password` | Cambia la contraseña con un token (`{ token, password }`) |
| `GET` | `/api/pokemon?limit=&offset=` | Listado paginado (incluye tipos y total) |
| `GET` | `/api/pokemon/suggest?q=` | Sugerencias predictivas por nombre o número |
| `GET` | `/api/pokemon/type/:type` | Pokémon por tipo |
| `GET` | `/api/pokemon/generation/:gen` | Pokémon por generación (1-9) |
| `GET` | `/api/pokemon/search/:name` | Búsqueda por nombre |
| `GET` | `/api/pokemon/:id` | Ficha completa (cadena evolutiva, Megaevoluciones, formas Gigamax y variantes/formas) |
| `GET` | `/api/favorites` | Favoritos del usuario autenticado |
| `POST` | `/api/favorites` | Agrega favorito (`{ pokemonId, name }`) |
| `DELETE` | `/api/favorites/:pokemonId` | Elimina favorito |
| `GET` | `/api/favorites/:pokemonId/check` | Indica si es favorito |
| `GET` | `/api/admin/users` | Lista entrenadores (solo admin) |
| `POST` | `/api/admin/users` | Crea entrenador (solo admin) |
| `PUT` | `/api/admin/users/:id` | Actualiza entrenador (solo admin) |
| `DELETE` | `/api/admin/users/:id` | Elimina entrenador y sus regalones (solo admin) |
| `GET` | `/api/admin/password-resets` | Solicitudes de recuperación vigentes (solo admin) |
| `POST` | `/api/admin/users/:id/password-reset` | Genera (y envía si hay email) un enlace de recuperación (solo admin) |
| `GET` | `/api/admin/favorites` | Lista regalones de todos (solo admin) |
| `POST` | `/api/admin/favorites` | Crea regalón para un entrenador (solo admin) |
| `PUT` | `/api/admin/favorites/:id` | Actualiza regalón (solo admin) |
| `DELETE` | `/api/admin/favorites/:id` | Elimina regalón (solo admin) |
| `GET` | `/api/admin/data-center/pokemon?types=&typeMode=&generations=&genMode=&variants=&limit=` | Analíticas filtradas (solo admin) |
| `GET` | `/api/admin/data-center/types` | Matriz de efectividad y datos de tipos (solo admin) |
| `GET` | `/api/admin/data-center/items?limit=&offset=&q=` · `.../berries?...` | Índice paginado de catálogos (solo admin) |
| `GET` | `/api/admin/data-center/pokemon/types?ids=` | Tipos de varios Pokémon en una petición (solo admin) |
| `GET` | `/api/admin/data-center/:category/status` · `POST /:category/refresh` | Estado y reconstrucción en segundo plano (solo admin) |

Todas las rutas aceptan el parámetro opcional `?lang=es|en`; por defecto responden en español. Las rutas de favoritos requieren `Authorization: Bearer <token>`. Las rutas `/api/admin/*` además exigen rol `admin`, validado contra la base de datos en cada petición.

El flujo completo de recuperación de contraseña (funcionamiento, variables, despliegue y seguridad) está documentado en [`GUIA-RECUPERACION-PASSWORD.md`](GUIA-RECUPERACION-PASSWORD.md).

## Dinamax y Gigamax

La ficha de detalle agrega una sección **Dinamax y Gigamax** después de las Megaevoluciones. Se calcula en el frontend porque PokéAPI no modela la transformación Dinamax: solo existen las formas Gigamax como variedades.

### Reglas que muestra la ficha

- **Disponibilidad:** todos los Pokémon pueden Dinamaxizar salvo Zacian (#888), Zamazenta (#889) y Eternatus (#890). Para esos tres se muestra un aviso y se ocultan los paneles de PS y movimientos.
- **Duración:** 3 turnos; termina antes si el Pokémon cambia o se retira.
- **Frecuencia:** una vez por combate y requiere la Banda Dinamax.
- **Movimientos:** todos los ataques se convierten en el Max Move de su tipo; los movimientos de estado se convierten en Maxibarrera.
- **PS:** se usa el multiplicador `1.5 + 0.05 × nivel`, con nivel Dinamax de 0 a 10 (de ×1,50 a ×2,00). El cálculo es una referencia sobre la estadística base de PS, igual que el resto de la ficha. Shedinja conserva siempre 1 PS.
- **Selector de nivel:** un control deslizante actualiza en vivo los PS resultantes y el multiplicador.

### Formas Gigamax

- Se obtienen de las variedades `-gmax` de la **especie actual**, no de la última evolución. Así Pikachu, Eevee y Meowth pueden mostrar su forma Gigamax aunque puedan evolucionar.
- Cada forma incluye arte oficial, tipos, altura aproximada, disponibilidad y requisito (Factor Gigamax), además de su movimiento G-Max exclusivo.
- **Toxtricity** (Aguda/Grave) y **Urshifu** (Brusca/Fluida) tienen dos formas: se muestran ambas tarjetas y se puede alternar la selección.
- **Eternamax** no es una forma Gigamax obtenible: aparece como tarjeta informativa en la ficha de Eternatus, marcada como forma de jefe no disponible para el jugador.
- Si la especie puede Dinamaxizar pero no tiene forma Gigamax, la sección sigue visible con un aviso que explica que solo 32 especies pueden Gigamaxizar.
- Ese aviso revisa la cadena evolutiva (`gmaxRelatives`): si una preevolución o una evolución posterior sí tiene Factor Gigamax, el mensaje nombra esa etapa en vez de decir que toda la especie no puede. Por ejemplo, Charmeleon avisa que Charizard sí Gigamaxiza y Persian recuerda que Meowth sí podía antes de evolucionar.

### Datos y límites

- PokéAPI no incluye los movimientos G-Max entre sus movimientos y la potencia de los Max Moves viene como valor de relleno. Los **19 Max Moves** genéricos (tipo, nombre y efecto) se mantienen en `frontend/src/utils/maxMoves.ts` porque alimentan el selector visual. Los **34 G-Max Moves** viven en `backend/src/services/gmaxMoves.ts` y llegan adjuntos como `gmaxMove` en cada forma de `gmaxForms`.
- La potencia de los movimientos G-Max depende del movimiento original (90–150); Rillaboom, Cinderace e Inteleon siempre usan 160.
- El peso de las formas Gigamax no se muestra porque PokéAPI entrega `10000` como valor de relleno. La altura se presenta como aproximada ("Más de X m").
- No hay selector shiny para el arte Gigamax en esta versión.

El detalle expone las formas en `gmaxForms` con `id`, `name`, `baseName`, `variant` (solo en formas dobles), `types`, `sprite`, `artwork`, `shinyArtwork`, `height` (en decímetros) y `gmaxMove` (`name`, `type`, `effect` y `fixedPower` opcional). Cuando la especie actual no tiene forma Gigamax, `gmaxRelatives` lista las otras etapas de su cadena que sí la tienen, con `id`, `name` y `direction` (`earlier` o `later`).

## Variantes y formas

La ficha individual de cada Pokémon incluye una sección **Variantes y formas** inmediatamente después de la cadena evolutiva. Muestra todas las variedades que PokéAPI asocia a la especie mediante `pokemon-species.varieties` y las clasifica según la taxonomía de [WikiDex](https://www.wikidex.net/wiki/Lista_de_Pok%C3%A9mon_con_diferentes_formas).

### Clasificación

| Categoría | Etiqueta | Ejemplos |
|---|---|---|
| `regional` | Formas regionales | Alola, Galar, Hisui, Paldea |
| `mega` | Megaevoluciones | Delegado a la sección existente |
| `primal` | Formas primigenias | Kyogre y Groudon primigenios |
| `gmax` | Gigamax | Delegado a la sección Dinamax |
| `battle` | Formas de combate | Zacian coronado, Aegislash filo, Palafin héroe |
| `cosmetic` | Variantes estéticas | Minior colores, Squawkabilly plumajes, tamaños |
| `attire` | Atuendos y accesorios | Gorras de Pikachu, cosplay, Zarude papá |
| `gender` | Variantes de género | Indeedee, Meowstic, Basculegion hembra |
| `alt-form` | Formas alternativas | Deoxys, Rotom, Kyurem, Oricorio, Calyrex |
| `totem` | Formas totémicas | Raticate, Marowak, Mimikyu totémicos |
| `special` | Variantes especiales | Pikachu/Eevee de compañero, Ursaluna luna carmesí |
| `non-playable` | Formas no jugables | Eternamax Eternatus, Floette eterna |

Las categorías `mega` y `gmax` se delegan visualmente a las secciones «Megaevoluciones» y «Dinamax/Gigamax» existentes mediante accesos destacados que enlazan a sus anclas, evitando duplicar datos y componentes.

### Arquitectura

La pertenencia de una forma a una especie **no** se decide por nombres: se toma de `pokemon-species.varieties`, que PokéAPI ya entrega al cargar la ficha. Cada variedad incluye `is_default`, nombre y URL (de donde se obtiene el ID numérico).

```
Pokémon 145 (Zapdos, is_default: true)
  ├── 145   zapdos
  └── 10170 zapdos-galar
```

**Backend:** `backend/src/services/variants.ts` contiene:

- **Registro de categorías** (`VARIANT_CATEGORIES`): etiqueta, tono visual, emoji, sección de destino, permanencia y efectos por defecto.
- **Reglas de clasificación** (`CLASSIFICATION_RULES`): expresiones regulares ordenadas de lo más específico a lo general. Una forma desconocida cae en `alt-form`.
- **Metadatos curados** (`VARIANT_METADATA`): descripciones, condiciones, región y nombres en español para cada variante conocida.
- **Constructor puro** `buildVariantFamily()`: recibe las variedades de `getSpeciesInfo()` y los tipos ya conocidos (`typesById`), sin hacer peticiones adicionales.

El módulo `gmaxVariantLabel` se extrajo a `gmaxLabels.ts` para evitar un ciclo de imports entre `pokemon.ts` (que importa `buildVariantFamily`) y `variants.ts` (que necesita la etiqueta de variantes Gigamax).

**Frontend:** `frontend/src/components/VariantsAndForms.tsx`:

- Cabecera colapsable con título, contador total (`N variantes`), descripción contextual y pills compactas con el número real de cada categoría.
- Chips de filtro por categoría (incluida «Todas») con contador y estado activo. La búsqueda por nombre aparece a partir de 6 formas locales y normaliza mayúsculas y acentos.
- Grid responsive de 2/3/4–5 columnas con tarjetas uniformes: artwork protagonista con `object-fit: contain`, nombre sin truncar (hasta dos líneas), badge de categoría, tipos, región, condición o descripción y permanencia. La tarjeta completa abre `/pokemon/:id`.
- Paginación progresiva con «Mostrar más variantes» (`PAGE_SIZE = 10`). Cambiar de filtro o de búsqueda reinicia la página y la barra de estado indica «Mostrando X de Y formas».
- Las variantes `mega` y `gmax` no se duplican: se ofrecen como accesos destacados a `#mega-title` y `#dynamax-title`, mientras sus fichas detalladas siguen en `MegaForms` y `DynamaxForms`.
- Los nombres de las Megaevoluciones salen del mismo catálogo que `variantFamily` (`megaVariantLabel`, derivado de `displayNameForVariant`), así que formas con prefijo como Meowstic, Magearna o Tatsugiri conservan títulos distintos en `#mega-title`.
- Al abrir la ficha de una forma concreta (por ejemplo #678, Meowstic macho), la sección de Megaevoluciones muestra solo la Mega de esa forma. Las alternativas de una misma forma (X/Y, normal/Z) siguen mostrándose juntas; ver una preevolución (por ejemplo Espurr, #677) muestra todas, porque ambas formas son evoluciones posibles.
- La cadena evolutiva muestra la variedad que se está viendo en lugar de la por defecto: desde la Mega de Meowstic hembra (#10326) aparece Espurr → Meowstic hembra (#10025). Mega y Gigamax se resuelven a su forma base para no incluir transformaciones temporales en la cadena. Si la forma es regional, las demás etapas se resuelven con su variedad de la misma región: #10230 muestra Growlithe de Hisui (#10229) → Arcanine de Hisui (#10230).
- Los Pokémon paradoja se presentan en un bloque independiente, separados de las formas locales, con su era (Pasado/Futuro/Presente) y enlace a su ficha. Al ver una paradoja se muestra su forma original como relativo `Presente`; al ver un original con dos contrapartes se muestran ambas.
- Estado vacío elegante cuando no hay variantes, cuando la búsqueda no encuentra coincidencias o cuando la familia solo contiene transformaciones delegadas.
- Barra de navegación inversa cuando se está viendo una variante (no la especie base): enlace a `/pokemon/:baseId`.
- El grid excluye la forma que se está viendo y ofrece las demás, incluida la base: en la ficha de Meowstic hembra (#10025) aparece Meowstic macho (#678) en vez de la propia hembra.
- `PokemonDetail` solo monta la sección cuando `variantFamily` está presente; el componente además cubre el estado vacío de forma defensiva.

**Sin tabla Prisma:** Los Pokémon no viven en PostgreSQL. El catálogo backend versionado (`variants.ts`) es la fuente de metadatos, siguiendo el patrón de `gmaxMoves.ts`.

`PARADOX_PAIRS` usa los 22 IDs oficiales de las paradojas de Escarlata/Púrpura (incluido el DLC) y se valida contra PokéAPI. Los nombres en español de las paradojas vienen de la API y coinciden con [WikiDex](https://www.wikidex.net/wiki/Pokémon_paradoja); las descripciones y la era se mantienen curadas en `variants.ts`. Al ver una paradoja, su relativo «presente» se resuelve con el par directo, no con el primero que tenga ese original.

Las relaciones del DLC se verifican contra [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Paradox_Pok%C3%A9mon) y la Pokédex oficial: **Electrofuria ↔ Raikou**, **Flamariete ↔ Entei**, **Ferroverdor ↔ Virizion**, **Ferromole ↔ Terrakion** y **Ferrotesta ↔ Cobalion**. Ferropaladín se asocia a **Gardevoir y Gallade** (dos pares con el mismo ID de paradoja), tal como indican Bulbapedia y la Pokédex oficial.

### Estructura de datos

**Respuesta de `GET /api/pokemon/:id`:**

```json
{
  "speciesId": 25,
  "variantFamily": {
    "speciesId": 25,
    "speciesName": "pikachu",
    "baseId": 25,
    "baseName": "pikachu",
    "baseDisplayName": "Pikachu",
    "currentId": 10094,
    "isDefault": false,
    "total": 15,
    "variants": [
      {
        "id": 10094,
        "name": "pikachu-original-cap",
        "displayName": "Pikachu con gorra original",
        "category": {
          "key": "attire",
          "label": "Atuendos y accesorios",
          "shortLabel": "Atuendo",
          "emoji": "🎩",
          "tone": "fuchsia",
          "section": "variants"
        },
        "description": "Pikachu con la gorra clásica de la región de Kanto.",
        "condition": "Evento de Pokémon Sol y Luna",
        "permanence": "permanent",
        "affects": "appearance",
        "availability": "event",
        "kind": "record",
        "navigable": true,
        "isCurrent": true,
        "sprite": "https://.../10094.png",
        "artwork": "https://.../10094.png",
        "types": ["electric"]
      }
    ]
  }
}
```

El campo `variantFamily` solo se incluye cuando hay variantes (`total > 0`) o Pokémon paradoja relacionados.

### Cómo añadir categorías o variantes

**Añadir una categoría:** registrar la entrada en `VARIANT_CATEGORIES` (definición, tono, sección, orden). El frontend la pinta automáticamente.

**Añadir metadatos de una variante:** agregar una entrada en `VARIANT_METADATA` con el slug (ej. `"pikachu-world-cap"`), especificando solo los campos que difieren del valor por defecto de la categoría.

**Clasificar una forma nueva:** si no casa con las reglas existentes, añadir una regla en `CLASSIFICATION_RULES` o crear una entrada en `VARIANT_METADATA` con la categoría deseada.

No hace falta tocar el frontend para añadir variantes: si PokéAPI las publica en `varieties`, aparecen automáticamente.

### Rendimiento

- No se consulta `/pokemon/{id}` por cada variante: el arte y sprite se derivan del ID.
- Se reutiliza la caché de especie del detalle (10 minutos en memoria).
- Los tipos de cada variante se obtienen del `typesById` que ya reúne la ficha (tipos base, Megas y Gigamax).
- Las imágenes cargan de forma diferida (`loading="lazy"`).
- Las categorías Mega y Gigamax no duplican datos en la respuesta: el frontend las redirige a las secciones ya existentes.

### Ejemplos reales

| Pokémon | Especie | Variantes | Categorías |
|---|---|---|---|
| Pikachu (#25) | 25 | ~16 (gorras, cosplay, Gigamax, compañero) | `attire`, `gmax`, `special` |
| Zacian (#888) | 888 | 1 (`zacian-crowned`) | `battle` (permanente) |
| Zapdos (#145) | 145 | 1 (`zapdos-galar`) | `regional` |
| Charizard (#6) | 6 | 3 (Mega X, Mega Y, Gigamax) | `mega`, `gmax` |
| Bulbasaur (#1) | 1 | 0 | — |

### Modelo de datos de variantes

Cada variante incluye:

| Campo | Tipo | Descripción |
|---|---|---|
| `kind` | `"record" \| "state"` | `record` para formas con ID propio; `state` reservado para estados sin registro (ej. Ilusión de Zoroark) |
| `navigable` | `boolean` | `true` si la forma tiene ruta `/pokemon/:id` |
| `permanence` | `"permanent" \| "temporary" \| "battle"` | Clasificación de la duración del cambio |
| `affects` | `"appearance" \| "stats" \| "both"` | Qué aspecto altera la variante |
| `availability` | `"playable" \| "event" \| "npc" \| "unavailable"` | Cómo se obtiene |

### Validaciones realizadas

- Pikachu: todas sus variedades, incluidas gorras (como `attire`), cosplay y Gigamax.
- Zacian coronado: clasificado como `battle` con `permanence: "permanent"` y condición «Equipar la Espada Oxidada».
- Zapdos de Galar: clasificado como `regional` con `region: "Galar"`.
- Pokémon con variantes regionales de Alola, Galar, Hisui y Paldea.
- Pokémon con varias categorías (Charizard: Mega + Gigamax).
- Pokémon sin variantes (Bulbasaur): la sección no se renderiza.
- Navegación inversa: desde una variante se puede volver a la especie principal.
- Pikachu-alola-cap clasificado como `attire`, no como `regional`.
- Zacian crowned con `permanence: "permanent"` (permanece mientras lleva el objeto).

## Sistema de animaciones

Toda la app comparte un único lenguaje de movimiento, centrado en `transform` y `opacity` (nunca se animan `width`, `height`, `top` ni `left`) y con respeto total a `prefers-reduced-motion`.

### Fundamentos

- **`frontend/src/lib/motion.ts`:** tokens centralizados — duraciones `fast 0.15 s`, `base 0.2 s`, `slow 0.35 s`; easings `easeOut` (entradas) y `easeIn` (salidas); un spring suave (`stiffness 300`, `damping 28`) para elementos interactivos; variants reutilizables `fadeIn`, `fadeUp`, `scaleIn`, `slideInRight` (drawer), `slideInUp` (bottom sheet) y `staggerContainer` (paso de 60 ms).
- **`MotionProvider`** (`src/context/`): `LazyMotion features={domAnimation} strict` + `MotionConfig reducedMotion="user"` en la raíz. Los componentes usan `m.*` en vez de `motion.*` para reducir el bundle.
- **`LayoutMotionProvider`:** carga `domMax` bajo demanda solo en el subárbol que necesita `layout`/`layoutId` (pestañas), en un chunk aparte.
- **`useReducedMotionSafe()`:** normaliza el hook de Framer Motion a booleano para desactivar por JS los casos que `MotionConfig` no cubre (count-up, Recharts, scroll).

### Dónde se aplica

| Superficie | Movimiento |
|---|---|
| Rutas | `AnimatePresence mode="wait"`, fade + desplazamiento de 10 px, 200 ms; `Suspense` con skeleton por ruta. |
| Pestañas del admin | Píldora con `layoutId`, spring suave; panel con fade + 8 px. |
| Stat cards | Entrada escalonada (60 ms), count-up y hover con `translateY(-2px)`. |
| Listas y grillas | Entrada/salida y reacomodación con `layout`, limitadas a 12 ítems animados por lista. |
| Modal / Drawer | Fade del fondo y entrada deslizada (abajo en móvil, derecha en desktop); salida manteniendo el portal montado. Foco atrapado y devuelto. |
| Formularios | Shake breve en error, mensajes con `role="alert"` y `aria-describedby`. |
| Gráficos | Recharts con `animationDuration: 600` y `isAnimationActive` desactivado con movimiento reducido. |
| Skeletons y vacíos | Shimmer, fade hacia el contenido y Poké Ball con flotación idle muy sutil. |
| Páginas públicas | Fade de artwork al cargar, hero con count-up, barras de stats con `scaleX`. |

### Rendimiento

- Las 8 rutas excepto la portada se cargan con `React.lazy`; Recharts y el panel de administración quedan fuera del bundle inicial.
- El bundle principal pasó de ~736 KB (209 KB gzip) a ~450 KB (145 KB gzip). El chunk de analíticas (~496 KB / 142 KB gzip) solo se descarga al entrar a `/admin`.
- `nginx.conf` habilita gzip (nivel 6) para JS, CSS, JSON y SVG.
- Se evita `will-change` permanente; no se animan más de ~20 elementos a la vez.

### Decisiones descartadas

- **Virtualización (`@tanstack/react-virtual`):** diferida; choca con `layout`/`AnimatePresence` en las listas que se reacomodan.
- **Radix y `vaul`:** no se usan; los diálogos ya tenían focus trap y no hay bottom sheets dedicados. shadcn se emplea solo como cliente de registro para traer MagicRings.
- **`date-fns`:** `src/features/admin/lib/dates.ts` ya usa `Intl` con zona `America/Santiago` y locale `es-CL`.
- **Arrastre para cerrar el Drawer:** requeriría cargar `domMax` en todo el árbol de portales; no justifica el coste.

## Tests

```bash
# Frontend (sin dependencias externas)
cd frontend
npm test

# Backend: unitarios + integración (requiere PostgreSQL en localhost:5432 y el seed aplicado)
cd backend
npx prisma generate
npx prisma db push
npm run seed
npm test
```

El backend levanta su propio servidor en el puerto 5000 para los tests de integración. Si ya hay uno corriendo, lo reutiliza.

### Configuración de pruebas y herramientas

- **`frontend/components.json`:** shadcn actúa solo como cliente de registro (`@react-bits` → React Bits) para traer MagicRings; no hay componentes Radix ni `vaul`. `frontend/tsconfig.json` activa `allowJs: true` para importar `MagicRings.jsx` desde TypeScript.
- **`frontend/vitest.config.ts`:** entorno `jsdom`, `setupFiles: ["./tests/setup.ts"]` (`configure({ asyncUtilTimeout: 3000 })`), `maxWorkers: 2`, `minWorkers: 1` y alias `@` → `src`.
- **`backend/vitest.config.ts`:** `globalSetup` (`tests/global-setup.ts`), `hookTimeout: 30000` y `fileParallelism: false`. El servidor de integración usa `TEST_PORT` (5000 por defecto) y se reutiliza si ya está levantado.

## Storybook

Storybook 9.1.16 sirve para revisar los componentes de forma aislada, sin levantar el backend.

```bash
cd frontend
npm run storybook          # servidor en http://localhost:6006
npm run build-storybook    # sitio estático en frontend/storybook-static/
```

- Las stories (CSF3) están junto a cada componente en `frontend/src/components/*.stories.tsx`; Vitest no las recoge porque solo incluye `tests/**/*.test.{ts,tsx}`.
- **`frontend/.storybook/main.ts`:** framework `@storybook/react-vite`, sirve `public/` como estático y replica el alias `@` de Vite. Los addons son `docs` y `a11y`; no se habilita `test` porque exige Vitest 3+ y el repo usa 1.6.1.
- **`frontend/.storybook/preview.tsx`:** importa `index.css` y aplica los mismos providers que `main.tsx` — `QueryClientProvider` sin reintentos, `MemoryRouter`, `LanguageProvider`, `MotionProvider` y `AuthProvider`. Las stories pueden sembrar sesión y favoritos con `parameters.authUser` y `parameters.favoriteIds`, sin llamadas a la API.
- El preview incluye fondos y viewports de 320, 375, 768 y 1440 px. MagicRings se muestra como póster CSS para no exigir WebGL2 en el iframe; el componente real sigue usándose en la ficha.

## Estructura

```
backend/
  prisma/schema.prisma     # User, Favorite, PasswordReset y DataCenterSnapshot
  prisma/seed.ts           # crea la cuenta administradora
  src/routes/              # definición de endpoints (incluye /api/admin)
  src/controllers/         # validación HTTP
  src/services/            # lógica de negocio, auth, contraseñas y caché de PokéAPI
  src/services/gmaxMoves.ts # catálogo curado de los 34 G-Max Moves
  src/services/gmaxLabels.ts # etiquetas para variantes G-Max dobles (desacoplado de pokemon.ts)
  src/services/variants.ts   # catálogo de categorías, clasificación y constructor de variantes
  src/services/dataCenter*.ts # analíticas, matriz de tipos, catálogos y snapshots
  src/services/i18n.ts     # idioma por petición, fallback y textos propios
  src/data/localizedNames.json # nombres y efectos es/en generados desde PokéAPI
  data/nameOverrides.json  # nombres curados (formas de Koraidon y Miraidon)
  data/artworkOverrides.json # fuente curada de assets locales y animados
  data/modelSources.json   # fuentes curadas de los GLB del piloto (id, slug, URL)
  models/source/README.md  # notas de preparación de los ZIP de origen
  scripts/                 # generate-localized-names.mjs, download-artwork-overrides.mjs, measure-artwork-bounds.mjs, extract_zip.py y convert-models.mjs (npm run convert-models)
  src/middleware/          # auth por token/rol y manejo de errores
  tests/
frontend/
  components.json          # shadcn como cliente de registro (@react-bits)
  .storybook/              # main.ts (framework, addons, alias @) y preview.tsx (providers, fondos y viewports)
  vitest.config.ts         # jsdom, setupFiles, workers y alias @
  src/pages/               # Home, detalle, favoritos, login, tipo y admin
  src/components/admin/    # CRUD de entrenadores y regalones
  src/components/          # buscador, card, MovesPanel, MoveDetails, MoveChip, Popover, SpriteLightbox, PokemonModel3D (visor GLB diferido), NoImagePlaceholder, MagicRings.jsx/.css, cadena evolutiva, megas, dinamax, variantes y filtros
  src/components/*.stories.tsx # stories CSF3 junto a los componentes que documentan
  src/components/forms/    # primitivas compartidas de Megaevoluciones y Gigamax
  src/components/layout/   # header, footer, navegación de la ficha y LanguageSwitcher
  src/context/             # AuthContext, MotionProvider y LayoutMotionProvider
  src/hooks/               # count-up, movimiento reducido, previews y restauración de scroll
  src/lib/motion.ts        # tokens y variants del sistema de animaciones
  src/features/admin/      # panel: tabs, tablas, drawers, modales, gráficos y esquemas zod
  src/features/dataCenter/ # Centro de Datos: secciones Pokémon, Tipos y catálogos
  src/i18n/                # index.tsx, runtime.ts, dictionaries.ts, dictionaryCache.ts, messages/en.* y localizedNames.json
  src/data/artworkOverrides.json # manifiesto generado de assets locales
  src/data/artworkBounds.json    # escala y centrado medidos por ID para el hero
  src/data/modelsManifest.json  # manifiesto generado de los GLB del piloto (6 IDs)
  src/data/models.ts           # tipado del manifiesto y hasModel3D(id)
  src/types/model-viewer.d.ts  # tipado JSX del custom element <model-viewer>
  src/utils/dynamax.ts     # multiplicador de PS, niveles y restricciones de Dinamax
  src/utils/maxMoves.ts    # Max Moves genéricos y nota de potencia
  src/services/api.ts      # cliente Axios tipado
  public/                  # favicon original (SVG, ICO y PNG), pokemon/ (assets locales) y models/ (GLB del piloto servidos por nginx)
  tests/
VARIANTES-FORMAS.md        # nota de investigación sobre formas y variantes
```

## Licencia

PokeChile se publica bajo **PolyForm Noncommercial License 1.0.0** (texto completo en [`LICENSE`](LICENSE)). Puedes usar, modificar y compartir el proyecto siempre que sea con fines **no comerciales**: estudio, proyectos personales, entretención, afición y otros usos permitidos por la licencia. No se permite usar el proyecto ni derivados para obtener rentabilidad económica.

Esta licencia cubre solo el código y el arte original de PokeChile. Los nombres, imágenes y marcas de Pokémon y de la Poké Ball pertenecen a Nintendo/Game Freak/The Pokémon Company; la licencia no concede derechos sobre ellos.

> Al ser una licencia no comercial, GitHub no la muestra como «open source» en la etiqueta del repositorio. El archivo `LICENSE` es igualmente público y aplicable.

## Decisiones y límites conocidos

- **Usuarios en base de datos:** contraseñas con scrypt y tokens HMAC firmados con `AUTH_SECRET`.
- **Recuperación de contraseña:** enlaces de un solo uso, guardados solo como hash SHA-256, con vigencia de 30 minutos (configurable), límite de solicitudes y respuesta genérica para no enumerar cuentas. Si no hay proveedor de correo configurado, el admin genera el enlace desde el panel.
- **Administración por rol:** el rol se valida en el backend contra la base de datos en cada petición; no se confía en datos del cliente.
- **Favoritos aislados por usuario:** el backend deriva el `userId` del token firmado, nunca de un header manipulable.
- **Regalones al eliminar cuentas:** al borrar un entrenador se eliminan también sus regalones.
- **Caché en memoria:** las respuestas sueltas de PokéAPI se guardan 10 minutos por proceso (cada instancia tiene la suya). El Centro de Datos, en cambio, persiste el dataset en PostgreSQL (`DataCenterSnapshot`) y lo precarga en memoria al arrancar; en el cliente usa `staleTime` de 1 h y `gcTime` de 24 h.
- **Idiomas:** el backend elige las variantes localizadas que ya trae PokéAPI y separa por idioma las cachés con texto visible. El diccionario `localizedNames.json` se genera una vez con `node backend/scripts/generate-localized-names.mjs`; no se consulta la API en tiempo de ejecución para traducir.
- **Dinamax calculado en el cliente:** PokéAPI no expone la transformación ni sus PS; el multiplicador y las restricciones viven en `frontend/src/utils/dynamax.ts`. Las formas Gigamax sí llegan desde la API como variedades de la especie.
- **Movimientos Max y G-Max curados:** PokéAPI no incluye los G-Max Moves y usa potencias de relleno para los Max Moves. Los Max Moves genéricos viven en el frontend; el G-Max Move de cada forma lo resuelve el backend y viaja en `gmaxForms[].gmaxMove`. Ambos catálogos deben revisarse al añadir especies nuevas.
- **Peso Gigamax omitido:** PokéAPI entrega `10000` como peso de relleno; se prefiere no mostrar un dato incorrecto.
- **Listados enriquecidos:** los tipos se obtienen con concurrencia limitada; la primera carga de una generación puede tardar unos segundos y luego queda en caché.
- **Esquema con `db push`:** no hay historial de migraciones; es un proyecto de demostración.
- **Favicon original:** el arte se dibujó desde cero (Poké Ball con paleta y estrella chilena) para no reutilizar fan art ni recursos de terceros. Pokémon y Poké Ball son marcas de Nintendo/Game Freak.
- **Docker Compose levanta servidores de desarrollo:** para producción hay que construir los artefactos y servir el frontend con un servidor estático.
- **Movimiento reducido:** todas las animaciones se desactivan con `prefers-reduced-motion`; las filas `<tr>` de las tablas no usan `layout` porque generarían anidamiento DOM inválido, así que esas listas se reordenan de forma instantánea.
- **Validación de formularios:** los formularios del panel usan esquemas zod compartidos (`frontend/src/features/admin/lib/formSchemas.ts`) que reflejan las mismas reglas que el backend; los mensajes de error son anunciados por lectores de pantalla.
- **MagicRings sin seguimiento de imagen:** se descartó mover la imagen del hero con los anillos por coste y complejidad; el canvas es decorativo (`aria-hidden`) y `pointer-events-none`, y el componente sigue el puntero con una influencia mínima (`followMouse={true}`, `mouseInfluence={0.1}`) y sin animación de entrada (`intro={false}`), solo con un parallax muy leve (`0.05`). En el desmontaje se liberan VAO/texturas/framebuffers/programas, pero **no se fuerza `WEBGL_lose_context.loseContext()`**: es innecesario al salir de la ruta y Firefox lo registra como «WebGL context was lost» (Chrome no lo muestra). Los handlers `webglcontextlost`/`webglcontextrestored` siguen activos para pérdidas reales de GPU o memoria.
