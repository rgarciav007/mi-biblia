# Mi Biblia

Plataforma de lectura, estudio y plan anual de la Biblia (Reina-Valera 1909). Funciona sin servidor y se puede instalar como app.

**Abrir la app:** https://rgarciav007.github.io/mi-biblia/

En el teléfono: abre la dirección en Chrome (Android) o Safari (iPhone) y elige «Instalar app» / «Agregar a pantalla de inicio».

## Código fuente

Aplicación web de lectura y estudio bíblico (Reina-Valera 1909). Funciona sin servidor: `dist/mi-biblia.html` es un único archivo autónomo.

## Construir
    node build.js        # genera dist/mi-biblia.html y dist/pwa/
    cp -r dist/pwa/* docs/   # actualiza el sitio publicado (GitHub Pages sirve /docs)

## Probar
    node test/unit.js    # datos, citas, plan anual (Node)
    node test/e2e.js     # 42 pruebas de extremo a extremo en Chrome (Playwright)
    node test/extra.js   # selector, presentación, modo lectura, estados del calendario

## Módulos (src/js)
| Archivo | Área |
|---|---|
| 01-bible.js | Base de datos bíblica, registro de versiones, índice plano |
| 02-refs.js | Interpretación y formato de citas (Juan 3:16-21, Sal 23, Gn 1-3…) |
| 03-store.js | Almacenamiento (IndexedDB → localStorage → memoria), respaldo |
| 04-search.js | Motor de búsqueda por palabras |
| 05-content.js | Temas, versículo del día, reflexiones (citas validadas al cargar) |
| 06-plan.js | Plan anual: generación (programación dinámica) y verificación |
| 07-xref.js | Referencias cruzadas (directas, inversas, compartidas) |
| 08-tts.js | Motor de voz (pausa con posición, reinicio, fragmentos, vigilancia) |
| 09-cards.js | Dibujo de tarjetas para compartir (Canvas) |
| 10-ui-core.js | Iconos, hojas, avisos, preferencias, historial, enrutador |
| 11-lib.js | Estado personal: plan, favoritos, carpetas, notas, última posición |
| 12…18 | Vistas: lector, reproductor y tarjetas, inicio, plan, buscador y temas, favoritos/notas/historial, ajustes |
| 99-app.js | Arranque y rutas |

## Añadir otra traducción
Llamar a `MB.Bible.registerVersion(id, { name, short, license, books:[66], text:[libro][capítulo][versículo], xr })` antes de iniciar; aparecerá en Ajustes. Respeta la licencia de cada texto.
