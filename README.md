# Ronda

Tableros de ideas y retrospectivas en tiempo real. Gratis, sin cuentas, privados por defecto y pensados primero para el móvil.

> Piensa en grupo sin crear cuentas. Tu tablero, solo para quien tú invites.

Esta es la **fase 1 (MVP)** del [plan de producto](https://claude.ai/artifact/9ojqYrm91vpbEYNWvQZ87u).

## Qué incluye

- **Tableros sin registro** con 6 plantillas (Retro clásica, Estrella de mar, Empezar/Parar/Seguir, Pros y contras, 4L, En blanco).
- **Enlaces imposibles de adivinar**: ID y claves de 128 bits. La clave va en el fragmento de la URL (`/b/<id>#k=<clave>`), así no aparece en registros del servidor ni en el `Referer`, y viaja dentro del WebSocket.
- **Tres permisos**: enlace de edición, enlace de solo lectura y clave de facilitador (guardada en el navegador de quien crea el tablero). El facilitador puede cambiar un enlace filtrado y quien lo usaba pierde el acceso al momento.
- **Tiempo real** con WebSockets, presencia (quién está conectado) y cambios optimistas con cola sin conexión.
- **Notas ocultas de verdad**: mientras están ocultas, el servidor no envía el texto ni el autor de las notas ajenas. Al revelar, todas se dan la vuelta a la vez.
- **Votos limitados** por persona, comprobados en el servidor.
- **Filtro por categoría**: la fila "Ver: Todas, Qué fue bien 3…" muestra solo una columna, se combina con el filtro de texto (los contadores pasan a "1 de 3"), se recuerda por tablero y se comparte con `?col=`. Atajos 0 a 6.
- **Mover notas** arrastrando con ratón o con el dedo (pulsación larga), con el menú "Mover a…" o con Alt + flechas.
- Editar y borrar con **Deshacer**, papelera de 30 días, temporizador, bloquear tablero, columna de acciones con responsable, "Crear acción", ordenar por votos, editar columnas.
- **Exportar** a Excel (.xlsx), Markdown, CSV y PDF (hoja de impresión), también "Solo esta columna".
- **Idiomas**: español (fuente), inglés y portugués. Los textos están en `src/app/lib/messages/` con plurales por `Intl.PluralRules`.
- **Accesibilidad** WCAG 2.2 AA: teclado completo, foco visible, anuncios educados para lector de pantalla, objetivos táctiles de 44 px, `prefers-reduced-motion`, propiedades CSS lógicas para RTL.
- **Contador de la portada** (prueba social): ideas, tableros, votos y personas reales, en rodillos de post-it que giran al verse, y un post-it "+N desde que abriste esta página" cuando sube mientras miras. Lo sirve el Durable Object `Stats` (solo totales, sin texto ni IP) en `GET /api/stats`, cacheado 60 s. La API manda `null` en cualquier cifra por debajo de 1.000, y la portada no enseña lo que sea `null`: al principio nada delata poco uso.
- **Privacidad**: sin cookies, sin rastreadores, sin fuentes ni scripts de terceros (Turnstile solo si se configura), CSP estricta, `noindex` en tableros, no se guardan IP. Los tableros sin actividad en 6 meses se borran.

## Portada y páginas legales

- La portada mantiene el formulario de creación arriba (la herramienta primero) y añade debajo: cómo funciona, para qué sirve, privacidad con afirmaciones comprobables, preguntas frecuentes y un pie con Términos, Privacidad y Contacto.
- Junto a "Crear tablero" se avisa de que crear un tablero supone aceptar los Términos y la Política de privacidad.
- `/terminos` y `/privacidad` (también `/terms`, `/privacy`, `/termos`, `/privacidade`) están en `src/app/lib/legal/` en español (referencia), inglés y portugués.
- **Antes de publicar**: rellena `src/app/lib/legal/config.ts` (responsable, país y correo de contacto) y pon `ready: true`. Mientras tanto las páginas muestran un aviso de borrador. Conviene que un abogado revise los textos antes del lanzamiento.

## Arquitectura

```
navegador (Svelte 5)  ──HTTPS──▶  Worker de Cloudflare  ──▶  Durable Object por tablero (SQLite)
                      ◀──WebSocket (hibernación)──────────────────┘
```

- `src/worker/index.ts`: API (`POST /api/boards`, `GET /api/boards/:id/ws`), cabeceras de seguridad y archivos estáticos.
- `src/worker/room.ts`: el Durable Object `BoardRoom`. Valida cada operación, la guarda y envía a cada persona su propia vista.
- `src/worker/board.ts`: lógica pura del tablero (permisos, votos, notas ocultas, papelera). Probada en `tests/board.test.ts`.
- `src/shared/`: protocolo y plantillas compartidos.
- `src/app/`: la interfaz (Svelte 5 + Vite, sin framework de servidor).

## Ejecutar en local

Requiere Node 22.

```bash
npm install
npm run dev          # compila la interfaz y arranca wrangler dev en http://localhost:8787
```

Para trabajar en la interfaz con recarga en caliente: `npx wrangler dev` en una terminal y `npm run dev:ui` en otra (Vite en http://localhost:5173 con proxy a la API).

Pruebas:

```bash
npm run check        # tipos (svelte-check y tsc)
npm test             # lógica del tablero (vitest)
npm run e2e          # con `npm run dev` en marcha: facilitador en escritorio + participante en móvil, con axe-core
```

## Desplegar en Cloudflare

1. Crea una cuenta gratuita en Cloudflare y ejecuta `npx wrangler login`.
2. `npm run deploy`. Durable Objects con SQLite funciona en el plan gratuito de Workers.
3. Opcional, recomendado en producción: crea un widget de [Turnstile](https://developers.cloudflare.com/turnstile/), pon la clave pública en `TURNSTILE_SITE_KEY` de `wrangler.jsonc` y la secreta con `npx wrangler secret put TURNSTILE_SECRET`.
4. Opcional: asigna un dominio propio en el panel de Workers.

## Pendiente para fases siguientes

Ver el plan: fases guiadas, modo proyector, "Enfocar a todos" en una columna, más idiomas (con RTL y CJK), cuentas opcionales y Storybook del design system.
