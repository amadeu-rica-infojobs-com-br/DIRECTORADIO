# Traspaso entre sesiones

Última actualización: 2026-12-18. Léelo al empezar una sesión nueva y actualízalo al terminar.

## Dónde estamos

- Hechos: planes 1, 2 y 2b (despliegue), reintentos de Radio-Browser (PR #6), analítica con GTM y consentimiento de cookies (PR #7, [diseño](specs/2026-11-13-analitica-consentimiento-design.md)), plan 3 (buscador por campos, sin IA) y plan 4 (valoraciones y textos legales; apagadas hasta completar «Activar las valoraciones»). El buscador con IA, la voz, los embeddings y las descripciones siguen aplazados.
- **Plan 5, rama `plan-5-seo`** (esta rama): páginas de género y país (`/genero/…`, `/pais/…`, `/pais/…/…`), índices `/generos` y `/paises`, sitemap (`/sitemap.xml`), `robots.txt` y fichas con datos estructurados `RadioStation`, Open Graph e indexación selectiva ([diseño](specs/2026-12-18-plan-5-seo-design.md), [plan](plans/2026-12-18-plan-5-seo.md)). Sin migraciones: todo se calcula al vuelo, con recuentos y sitemap en caché de 5 horas.
- **Umbral de indexación medido, no provisional:** `INDEX_MIN_POPULARITY = 50` (`src/catalog/constants.ts`) se fijó con datos reales de Neon en la Task 1.
- **Medición en Neon (Task 7, `EXPLAIN ANALYZE`, conexión directa):** recuentos por país y género ~29 ms, fichas indexables para el sitemap ~17 ms, `rankStations` con `{ country: 'ES', genre: 'rock' }` ~39 ms (objetivo: 300 ms; el `statement_timeout` es de 5 s).
- **Nota de build:** `/generos` y `/paises` se renderizan en cada petición (`dynamic = 'force-dynamic'`), así que `next build` ya no lee la base de datos para ellas y una caída de Neon durante el build no rompe el despliegue. Los recuentos que muestran siguen viniendo de la caché de 5 horas.
- **Tras fusionar el plan 5:**
  1. Comprobar `https://directoradio.com/sitemap.xml` y `robots.txt` en producción.
  2. Enviar el sitemap en Google Search Console.
  3. Actualizar la máquina `daily-job` si sigue con una imagen anterior al PR #18: `fly machine update 8d99350be19498 --image <imagen> -a directoradio-audio`.
- **Pendientes del responsable:** elegir en GTM entre Consent Mode básico o avanzado; completar el apartado «Responsable» de la política de cookies si falta; revisión legal y variables de Vercel para activar las valoraciones (ver abajo).
- Forma de trabajar: skills de **superpowers** (brainstorming → writing-plans → executing-plans), con diseños en `docs/superpowers/specs/` y planes en `docs/superpowers/plans/`. Registro de avance en `.superpowers/sdd/<plan>/progress.md` (no está en git).

## Preparar la máquina nueva

1. Clonar el repositorio y ejecutar `npm ci`.
2. Superpowers en la extensión de VS Code: `/plugin` no funciona ahí. Hay que usar la CLI que viene con la extensión:
   ```powershell
   & "$env:USERPROFILE\.vscode\extensions\anthropic.claude-code-<versión>-win32-x64\resources\native-binary\claude.exe" plugin install superpowers@anthropic-plugin-directory
   ```
   El catálogo se llama `anthropic-plugin-directory`; `claude-plugins-official` no existe en este entorno. Después, recargar la ventana.
3. CLIs: `winget install Fly-io.flyctl` y `npm i -g vercel`. Después, `fly auth login` y `vercel login`. Winget no añade `fly` al PATH de la sesión abierta: hay que abrir una terminal nueva.
4. `.env.production.local` (contiene `DATABASE_URL`, `DATABASE_URL_DIRECT` y `PLAYS_IP_SALT`) no está en git. Hay que copiarlo a mano por un canal seguro o regenerarlo desde Neon. Nunca se pega en el chat.

## Producción

| Pieza | Dónde | Notas |
|---|---|---|
| Web | Vercel, proyecto `directoradio`, `fra1` | Cada fusión en `main` se publica sola. `www` → 308 → apex. |
| Proxy de audio | Fly, app `directoradio-audio`, región `fra` (`mad` está retirada) | `https://audio.directoradio.com`. Se despliega desde GitHub Actions. |
| Tarea semanal | Máquina Fly `daily-job` (`8d99350be19498`), `--schedule daily` | Se despierta cada día, pero solo trabaja los lunes (hora de Madrid); el resto de días registra `weekly_job_skipped` y sale. Para lanzarla otro día: `node dist/daily.mjs --force`. Va **anclada a una imagen**: tras cada deploy, `fly machine update 8d99350be19498 --image <nueva> -a directoradio-audio`. |
| Base de datos | Neon, Frankfurt, Postgres 17 | `statement_timeout = 5s` en el rol; las tareas lo anulan. |
| DNS | Cloudflare, **todo en «DNS only» (nube gris)** | Con la nube naranja, Vercel recibe la IP de Cloudflare (rompe el límite por IP) y Fly no puede emitir el certificado (525). |

Registros DNS: `A @ 76.76.21.21`, `CNAME www cname.vercel-dns.com`, `A audio 66.241.124.12`, `AAAA audio 2a09:8280:1::1ec:c6f9:0` y `CNAME _acme-challenge.audio audio.directoradio.com.wkdw0lg.flydns.net`.

## Trucos aprendidos

- `fly machine run <imagen> -- node -e "..."`: sin el `--`, flyctl interpreta `-e` como su opción `--env` y la máquina ejecuta solo `node`. Para scripts con comillas, pasar el código en base64 y usar `eval(Buffer.from('...','base64').toString())`.
- Las pruebas de P9 se pueden repetir con máquinas efímeras (`--rm --restart no --detach`) y leer el resultado con `fly logs --no-tail --machine <id>`.
- Los `proxy_error` 404 `not_found` que aparecen en los logs son escáneres de Internet. No son un fallo.
- La prueba del límite de reproducciones sumó 30 reproducciones ficticias a Cadena 100 (`7cadf477-…`).
- En la red de la oficina (Netskope), los streams proxiados, `fly ssh` y el puerto 5432 no funcionan, y curl necesita `--ssl-no-revoke`. En otra red, nada de esto debería hacer falta.
- En Windows: PowerShell bloquea `npx.ps1` y `vercel.ps1` (política de ejecución). Usa `cmd /c`, `vercel.cmd` o `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. Vitest falla con "failed to find the current suite" si la unidad va en minúscula (`c:\`): lánzalo con `cmd /c "cd /d C:\PROJECTES\DIRECTORADIO\DIRECTORADIO && npx vitest run …"`.
- Docker Desktop no arranca solo: ábrelo antes de `npm test` o `docker compose up -d`.
- Radio-Browser (`de1`, el único servidor activo) corta conexiones a ratos; `fetchAllStations` reintenta cada página.

## Borrado de los datos de un email (RGPD)

Cuando alguien pida borrar sus datos (escribe a `amadeurm@gmail.com`):

1. Comprobar razonablemente que la petición viene del dueño del email (por ejemplo, responder desde esa misma dirección).
2. Ejecutarlo contra producción con la conexión directa de `.env.production.local`, o desde una máquina temporal de Fly:
   ```bash
   fly machine run <imagen> node dist/forget-email.mjs persona@example.com --rm --restart no --region fra -a directoradio-audio
   ```
   En local con la base de datos de producción: `DATABASE_URL_DIRECT=… npm run ratings:forget -- persona@example.com`.
3. El script borra sus votos (y recalcula la media de esas emisoras), sus intentos y su email verificado, con lo que sus cookies de votante dejan de valer. Imprime cuántas filas ha borrado: guardar esa salida.
4. En Brevo: borrar el contacto y los registros de envío de ese email (*Contacts* y *Transactional → Logs*), como dice la política de privacidad.
5. Contestar a la persona en un mes como máximo.

## Activar las valoraciones (plan 4)

Las valoraciones van apagadas (`RATINGS_ENABLED` sin definir) hasta completar esta lista. Las páginas legales se publican siempre.

1. **Titular:** hecho (`src/legal/owner.ts`: Amadeu Rica). Si algún dato vuelve a quedar en `PENDIENTE` con `RATINGS_ENABLED=true`, el build de producción falla.
2. **Revisión legal:** que un abogado revise `/aviso-legal`, `/privacidad`, `/politica-de-cookies` y el texto junto a la casilla del voto.
3. **Brevo:**
   - crear la cuenta (plan gratuito) y, en *Senders, Domains & Dedicated IPs → Domains*, autenticar `directoradio.com`;
   - dar de alta en Cloudflare los registros DNS que indique Brevo (código de verificación, DKIM y DMARC; SPF si lo pide), **todos en «DNS only»**;
   - crear el remitente `no-responder@directoradio.com`;
   - generar una clave de API (*SMTP & API → API Keys*).
4. **Turnstile:** en Cloudflare, *Turnstile → Add widget*:
   - dominio `directoradio.com`;
   - modo *Invisible* (o *Managed*);
   - anotar la clave del sitio y la secreta.
5. **Variables en Vercel (Production):**
   - `RATINGS_SECRET`: 32 bytes aleatorios en hexadecimal; se generan con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Si se cambia, se invalidan las cookies de votante;
   - `BREVO_API_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`;
   - `SITE_URL=https://directoradio.com`;
   - `PLAYS_IP_SALT` ya existe en Production; sin ella, las valoraciones se quedan apagadas aunque `RATINGS_ENABLED=true`, porque no habría límites por IP. Lo mismo sin `RATINGS_SECRET`. Sin `BREVO_API_KEY`, cada envío responde 502;
   - por último, `RATINGS_ENABLED=true`.

   Las `NEXT_PUBLIC_*` se fijan al compilar: volver a desplegar después de añadirlas.
6. **Comprobación:** votar una emisora con un email propio, confirmar el enlace del email y ver la media en la ficha.
