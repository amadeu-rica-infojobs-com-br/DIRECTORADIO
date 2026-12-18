# Plan 5: páginas de género y país, sitemap y datos estructurados

Fecha: 2026-12-18. Desarrolla el apartado 6.10 del [diseño v1](2026-11-04-directoradio-v1-design.md).

Las decisiones marcadas con **[propuesta]** las tomó el asistente y el responsable no las ha discutido una a una.

## 1. Para qué

Hoy Google solo puede indexar la portada y las fichas, que no tienen ni sitemap, ni datos estructurados, ni Open Graph propio. El buscador (`/buscar`) lleva `noindex` a propósito: su comentario ya dice que el posicionamiento corresponde a `/genero` y `/pais`, que todavía no existen.

El objetivo es que lleguen visitas desde Google por dos caminos:

- búsquedas genéricas como «radio rock online», «emisoras de Argentina» o «radio de noticias en España», que aterrizan en páginas de listado;
- búsquedas del nombre de una emisora, que aterrizan en su ficha.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
- Páginas de listado por género, por país y por país y género, indexables cuando tienen contenido suficiente.
- Un sitemap con todo lo indexable, y un `robots.txt` que apunte a él.
- Datos estructurados `RadioStation` y Open Graph en todas las fichas.
- Indexación selectiva de fichas, para que Google no vea miles de páginas casi vacías.

**No-objetivos**
- Textos de introducción escritos a mano o generados con IA. Cada listado lleva una frase fija con la cifra real.
- Versiones en otros idiomas o con prefijo de país en la URL.
- Cambios en la base de datos o en la tarea de los lunes.

**Anti-objetivos**
- Que Google indexe páginas vacías o casi vacías: fichas flojas, países con una emisora, combinaciones con dos.
- Que un enlace que funcionaba deje de funcionar porque una página baja del umbral (debe seguir viéndose, con `noindex`).
- Que Google llegue a una emisora que no suena.
- Que estas páginas pongan lenta la portada, el buscador o Neon.

## 3. Restricciones

- Next.js 16.4.5 (App Router). Hay que leer la guía de `node_modules/next/dist/docs/` antes de escribir `sitemap.ts`, `robots.ts` y la caché.
- Neon tiene `statement_timeout = 5s` en el rol de la web.
- Catálogo: más de 40.000 emisoras de todo el mundo, 13 géneros fijos y unos 200 países, guardados como código ISO (`ES`). Las fichas no tienen descripción: la IA está aplazada.
- Vercel publica cada fusión en `main` al momento. Este plan no tiene migraciones, así que no hay orden especial de despliegue.

## 4. Enfoques considerados

- **A. Calcularlo al vuelo con caché (elegido).** La regla de indexación de una ficha es una condición SQL que se evalúa al servirla y al generar el sitemap. Los recuentos por país y por país y género salen de una consulta agrupada que se guarda en caché **5 horas** (el responsable pidió 5 horas en lugar de 1). Los listados reutilizan `rankStations`. No toca la base de datos ni la tarea semanal, y los cambios llegan solos en unas horas.
- **B. Precalcularlo en la tarea de los lunes.** Una columna `indexable` y una tabla de recuentos que recalcula la tarea semanal. Descartado: necesita migración, une el posicionamiento a una máquina de Fly que hay que actualizar a mano tras cada deploy, y una emisora que gana popularidad espera al lunes.
- **C. Generarlo todo estático en cada build.** Descartado: miles de páginas en cada build, y los datos quedan viejos entre deploys.

## 5. Qué emisoras cuentan

- **Visible:** la condición que ya existe (`visibleSql` en `src/catalog/search.ts`): `status = 'activa'` y menos de 3 fallos seguidos en la comprobación del stream. Los listados y los recuentos usan solo emisoras visibles, igual que la portada y el buscador.
- **Ficha indexable:** visible y, además, una de estas dos condiciones:
  - es española (`country_code = 'ES'`), tenga o no logo o popularidad;
  - tiene logo y supera un mínimo de popularidad.
- **Umbral de popularidad:** lo fija el builder después de medir en Neon cuántas fichas entran con cada corte. El objetivo es que las fichas indexables de fuera de España sean unas pocas miles. La medida puede ser `rb_click_count`, `play_count` o una mezcla, a criterio del builder, siempre que sea una condición SQL sencilla y no el ranking completo.
- **«Stream sano»** se interpreta como «visible» (menos de 3 fallos seguidos), sin exigir que la última comprobación haya ido bien **[propuesta]**. Así una caída puntual no saca la ficha del índice.
- Una ficha oculta por fallos lleva `noindex` aunque sea española **[propuesta]**.

## 6. Páginas de listado

### 6.1 Direcciones

| Página | Ejemplo | Se indexa |
|---|---|---|
| Género | `/genero/rock` | Siempre, salvo `variada` (12 páginas). |
| País | `/pais/espana` | Si tiene **más de 5** emisoras visibles (6 o más). |
| País y género | `/pais/espana/rock` | Si tiene **más de 5** emisoras visibles y el género no es `variada`. Para todos los países. |
| Índice de géneros | `/generos` | Siempre. |
| Índice de países | `/paises` | Siempre. |

- El slug del género es su valor actual (`clasica`, `country-folk`, `hip-hop`…).
- El slug del país sale de su nombre en español sin tildes, con el `slugify` que ya existe sobre `countryName` (`src/lib/country.ts`): `espana`, `reino-unido`, `estados-unidos`. Los países sin nombre conocido no tienen página.
- `/pais/es` (el código ISO, en cualquier caja) redirige con 308 a `/pais/espana` **[propuesta]**. Lo mismo para `/pais/es/rock`.
- **`variada` no se indexa** (decisión del responsable). Es el cajón de las emisoras a las que no se les pudo deducir el género (`resolveGenre`). `/genero/variada` y `/pais/{país}/variada` existen y funcionan, pero llevan `noindex, follow`, no entran en el sitemap y no aparecen en los bloques de enlaces. En `/generos` sí aparece, como el resto.
- Una página con **0** emisoras visibles, o con un slug de país o de género desconocido, da 404. Con entre 1 y 5 emisoras se ve normal, pero con `noindex, follow`, y no entra en el sitemap. Así, si un país baja del umbral una semana, sus enlaces no se rompen.

### 6.2 Qué muestra

```
Radio rock de España                              ← h1
47 emisoras de rock de España para escuchar       ← frase fija con la cifra real
en directo, gratis y sin descargas.
[Filtros]
[tarjeta] [tarjeta] [tarjeta] ...                 ← orden de popularidad (rankStations), tal cual
« 1 2 3 »                                         ← ?pagina=N
Otros géneros en España: Pop · Noticias · ...     ← solo enlaces a páginas indexables
Rock en otros países: México · Argentina · ...
```

- Los textos (h1, frase, títulos de los bloques de enlaces, `<title>` y meta description) van en `src/i18n/es-ES.ts`, con plural. El builder ajusta la redacción para que suene natural con cada género («de noticias», «de música clásica», «generalistas»…).
- **Orden:** el mismo de la portada, sin cambios en `rankStations`. Eso incluye el empujón a las emisoras españolas, también en las páginas de género sin país (`/genero/rock` empieza por el rock español). Es decisión del responsable: el público es hispanohablante.
- **Filtros:** la barra de filtros actual (`FilterBar`) con el país y el género de la página ya marcados. Cambiar un filtro lleva a `/buscar`, igual que desde la portada **[propuesta]**.
- **Paginación:** `?pagina=N`, con el componente `Pagination` actual. Cada página lleva su propia canónica (la página 1 sin parámetro). Solo la página 1 entra en el sitemap.
- **Bloques de enlaces:**
  - en la página de un país, sus géneros con página indexable;
  - en la de un género, los países con una combinación indexable de ese género, ordenados por número de emisoras;
  - en una combinación, los dos bloques del esquema.

  El builder limita la longitud de cada bloque si hace falta (por ejemplo, los 20 primeros más un enlace a `/paises`).
- **`/generos`:** los 13 géneros con su número de emisoras.
- **`/paises`:** los países con al menos una emisora visible, por orden alfabético, con su número de emisoras.

### 6.3 Cómo se llega a ellas

- En la ficha, el país y el género pasan a ser enlaces a `/pais/{slug}` y `/genero/{slug}`.
- Las tarjetas (`StationCard`) no cambian: toda la tarjeta ya es un enlace a la ficha y no se pueden anidar enlaces.
- El pie (`SiteFooter`) añade enlaces a `/generos` y `/paises`.

## 7. Fichas

- **`robots`:** `noindex, follow` si la ficha no es indexable (apartado 5). Las indexables no llevan nada especial.
- **Canónica:** `/emisora/{slug}`.
- **Meta description y Open Graph:** como no hay descripción, una frase fija del tipo «Escucha {nombre} en directo: radio {género} de {país}». Si algún día hay descripción, se usa esa. `og:image` es el logo de la emisora si es una URL `https`; si no, la imagen por defecto del sitio.
- **Datos estructurados:** un bloque JSON-LD `RadioStation` en todas las fichas, sean indexables o no. Lleva:
  - nombre, URL de la ficha y logo;
  - web oficial (`sameAs`), si la hay;
  - país (`address.addressCountry`);
  - idiomas y género, con las propiedades de schema.org que el builder considere más adecuadas;
  - `aggregateRating` solo si tiene votos verificados.

  Se comprueba con la prueba de resultados enriquecidos de Google y el validador de schema.org: basta con que no haya **errores** **[propuesta]**. Google no tiene un resultado enriquecido propio para `RadioStation`, y avisará de que falta la dirección postal, que no tenemos. Esos avisos se aceptan; no se busca que la ficha salga con estrellas.

## 8. Sitemap y robots

- **`/sitemap.xml`** (`src/app/sitemap.ts`) incluye:
  - la portada, `/generos` y `/paises`;
  - las páginas legales (`/aviso-legal`, `/privacidad` y `/politica-de-cookies`);
  - las 12 páginas de género indexables (todas menos `variada`);
  - las páginas de país y de combinación indexables;
  - las fichas indexables, con `lastModified` igual a `updated_at`.

  No incluye `/buscar` ni nada con `noindex`. Se regenera cada **5 horas**. Si se acercara a 50.000 URL, se divide con `generateSitemaps`. No se espera: serían unas pocas miles.
- **`/robots.txt`** (`src/app/robots.ts`): permite todo excepto `/api/` y `/valoraciones/`, y enlaza al sitemap.

## 9. Caché y rendimiento

- **Una consulta agrupada en caché 5 horas** (`unstable_cache`, igual que `src/catalog/filter-options-cached.ts`) da los recuentos de emisoras visibles por país, por género y por país y género. De ahí salen:
  - qué páginas son indexables;
  - los bloques de enlaces;
  - `/generos` y `/paises`;
  - las páginas de listado del sitemap.
- **El sitemap** también se guarda 5 horas, incluidas las fichas indexables.
- **Las páginas de listado** se regeneran cada 5 minutos (`revalidate = 300`), como la portada y las fichas **[propuesta]**. Así el orden de popularidad se mantiene al día; los recuentos y la indexabilidad de esas páginas siguen la caché de 5 horas.
- **La ficha** calcula si es indexable con los datos de la propia fila, sin consulta extra.
- Hay que medir en Neon, con `EXPLAIN ANALYZE`, la consulta de recuentos, la de fichas indexables y un listado de país y género. Objetivo: menos de 300 ms en los listados y, en las otras dos, que quepan holgadamente en los 5 s de `statement_timeout`.

## 10. Pruebas

- **Unitarias (Vitest):**
  - el slug de país, de código a slug y de slug a código, incluidos los nombres con tildes y los países sin nombre;
  - la regla de ficha indexable;
  - la regla de página indexable, con 0, 5 y 6 emisoras, y con `variada`;
  - el JSON-LD;
  - la frase con plural.
- **Base de datos (como las pruebas actuales con Docker):** los recuentos y la selección de fichas indexables.
- **E2E (Playwright):**
  - una página de género, una de país y una combinación muestran emisoras;
  - `/pais/es` redirige;
  - un slug desconocido da 404;
  - `/sitemap.xml` y `/robots.txt` responden;
  - la ficha enlaza a su país y su género.

## 11. Lo que queda en manos del builder

- El umbral de popularidad y la medida exacta (apartado 5), tras medir en Neon.
- La redacción exacta de los textos y su concordancia con cada género.
- Las propiedades de schema.org para el idioma y el género.
- Cuántos enlaces muestra cada bloque, y el diseño visual de `/generos` y `/paises` dentro del estilo actual.
- Si conviene dividir el sitemap.
