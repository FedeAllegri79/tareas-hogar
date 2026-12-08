# Seguridad y privacidad

| Qué | Dónde | Quién lo puede ver |
|---|---|---|
| Código de la app | `tareas-hogar` (público) y GitHub Pages | Cualquiera. No contiene datos ni claves |
| Registros, puntos, premios | IndexedDB de cada teléfono | Quien tenga el teléfono desbloqueado |
| Copia sincronizada | `tareas-datos/datos/tareas.enc.json` (privado) | Solo ustedes, y **cifrada** |
| Token de GitHub y contraseña de datos | `localStorage` de cada teléfono | Nunca se suben |

- **AES-256-GCM**, clave derivada con **PBKDF2-SHA256 (310 000 iteraciones)** y sal aleatoria; IV nuevo en cada escritura. Implementación: [`app/js/crypto.js`](../app/js/crypto.js).
- La app se niega a sincronizar si el repositorio de datos es público.
- Token fine-grained con acceso **solo** a `tareas-datos` y permiso *Contents: Read and write*.
- La contraseña no se puede recuperar. Si se pierde un teléfono, revocar su token en GitHub.
