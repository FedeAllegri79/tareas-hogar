# Tareas del hogar

App para que **Fede y April** registren las tareas de la casa que hace cada uno, sumen puntos, resten por lo que le molesta al otro y vean a fin de mes quién ayudó más a mantener el hogar. Incluye las tareas de **India** (paseos, comida, baño, veterinario…).

Es una **PWA** con la misma arquitectura que [`finanzas-hogar`](https://github.com/FedeAllegri79/finanzas-hogar) y [`nutricion-hogar`](https://github.com/FedeAllegri79/nutricion-hogar): se abre en Safari, se agrega a la pantalla de inicio y funciona sin internet. Los datos viven en cada teléfono y se sincronizan, cifrados, con el repositorio privado `tareas-datos`.

**App:** https://fedeallegri79.github.io/tareas-hogar/

## Qué hace

| Sección | Para qué |
|---|---|
| Hoy | Puntos del día y del mes de los dos, racha, atajos de un toque (con deshacer), tarjeta de India y "algo que molestó" |
| Historial | La semana día por día, gráfico por día y filtro por persona; tocar un registro lo edita |
| Competencia | Carrera del mes con proyección, premio y prenda, cierre del mes con ganador, retos semanales con bonus, logros y palmarés |
| Métricas | Reparto del trabajo, puntos por categoría, India, lo que más hizo cada uno, restas y tendencia de 6 meses |
| Más | Catálogo de tareas y restas (puntos editables), retos, premios por mes, ajustes, sincronización y backup |

## Puntaje

- Cada tarea suma sus puntos; cada cosa que molesta resta los suyos. Los puntos se **copian al registrar**: cambiar el catálogo no reescribe la historia.
- Retos semanales: bonus para cada uno que lo cumple; cuentan en el mes de su lunes.
- Total del mes = tareas − restas + bonus. Gana quien tenga más. Al cerrar el mes se guarda una foto de los totales: editar después no cambia al ganador anunciado.
- El catálogo inicial (34 tareas, 11 restas) es una **propuesta editable**: aproximadamente 1 punto cada 2 o 3 minutos de trabajo, con extra para lo que nadie quiere hacer.

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [Seguridad](docs/seguridad.md)
- [Guía de instalación](docs/guia-instalacion.md)

## Desarrollo

```bash
npm test                      # pruebas de cálculo y cifrado (Node 18+)
npm run serve                 # sirve app/ en http://localhost:8767
npm run e2e                   # punta a punta en Chromium (requiere Playwright)
python3 scripts/sw_lista.py   # regenera la lista de archivos del service worker
```

Cada push a `main` corre las pruebas y, si pasan, publica `app/` en GitHub Pages. Al cambiar archivos, subir `VERSION` en `app/sw.js` y `APP_VERSION` en `app/js/app.js`.
