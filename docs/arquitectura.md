# Arquitectura

Rev. 0 · 2026-12-08

## 1. Base técnica (heredada de finanzas-hogar y nutricion-hogar)

- **PWA estática**: HTML + CSS + JavaScript (módulos ES), sin frameworks ni build. GitHub Actions publica `app/` en GitHub Pages solo si pasan las pruebas.
- **Local primero**: estado en IndexedDB; el service worker guarda los archivos para usarla sin conexión.
- **Sincronización**: `datos/tareas.enc.json` en el repositorio **privado** `tareas-datos`, cifrado en el teléfono con AES-256-GCM (PBKDF2-SHA256, 310 000 iteraciones). Ciclo bajar → descifrar → fusionar → cifrar → subir, con el `sha` como control de concurrencia.
- **Fusión por registro**: `id`, `updatedAt` (reloj híbrido), `by` y `deleted`. Gana el `updatedAt` más alto; `config` se fusiona por clave.
- **Catálogo sembrado** con ids fijos y `updatedAt = 1`: los dos teléfonos siembran lo mismo sin duplicar, y cualquier edición o baja manual gana.

## 2. Módulos (`app/js/`)

| Archivo | Responsabilidad |
|---|---|
| `app.js` | Arranque, pestañas, barra de día / semana / mes, botón + |
| `store.js` | Estado, IndexedDB, reloj híbrido, fusión, siembra del catálogo |
| `sync.js`, `crypto.js` | Sincronización cifrada (igual que nutrición, otras rutas) |
| `catalogo.js` | Categorías, tareas y restas iniciales, logros |
| `calc.js` | **Todos los cálculos** (puros, probados con Node) |
| `forms.js` | Registro de un toque, selector completo, formularios |
| `views.js` | Pantallas |
| `ui.js`, `util.js` | Componentes y utilidades |

## 3. Modelo de datos

| Colección | Campos |
|---|---|
| `tareas` | `nombre`, `categoria` (cocina/limpieza/ropa/india/compras/casa/otros), `puntos`, `emoji`, `favorita` (atajo), `activa` |
| `faltas` | `nombre`, `puntos` (positivo; se resta), `emoji`, `activa` |
| `registros` | `persona`, `fecha`, `tipo` (tarea/falta), `refId`, `nombre`, `categoria`, `emoji`, `puntos` (copia), `cant`, `nota`, `by` (quién lo cargó) |
| `retos` | `semana` (lunes), `titulo`, `tareaId` o `categoria`, `cantidad`, `bonus` |
| `meses` | id `YYYY-MM`: `premio`, `prenda`; al cerrar: `cerrado`, `ganador`, `totales`, `cerradoEn` |
| `config` | `personas`, `perro`, `premio` y `prenda` por defecto |

## 4. Cálculos

- Valor de un registro: $v = s \cdot p \cdot n$, con $s = +1$ (tarea) o $-1$ (resta), $p$ puntos copiados y $n$ cantidad.
- Total del mes: $T = \sum v + B$, con $B$ = bonus de los retos cuyo lunes cae en el mes.
- Proyección: $T \cdot d_{mes} / d_{transcurridos}$.
- Reparto del trabajo: puntos de tareas de cada uno sobre el total de tareas (sin restas ni bonus).
- Racha: días seguidos con al menos una tarea; sigue viva si hoy todavía no se hizo nada.
- Cierre: foto de los totales y logros; el palmarés usa la foto si existe.
