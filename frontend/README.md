# Frontend de LABORATORIO CHAT

Cliente web del taller con React, Vite, Tailwind CSS 4 y Socket.IO. Requiere el [backend del proyecto](../backend/README.md) y PostgreSQL disponibles.

## Desarrollo y compilación

Desde `frontend/`, en PowerShell:

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
bun install --frozen-lockfile
bun --bun run dev
```

Abre [LABORATORIO CHAT](http://localhost:5173). La variable `VITE_BACKEND_URL` apunta por defecto a `http://localhost:3000`. El backend debe permitir `http://localhost:5173` como `CLIENT_ORIGIN`.

```powershell
bun --bun run build
bun --bun run preview
```

`build` genera `dist/`. Detén el servidor de desarrollo antes de iniciar `preview`, que usa el mismo puerto para conservar el origen permitido por el backend.

## Funcionamiento

- `App` conserva la sesión en `sessionStorage` para la pestaña actual. Una sesión inválida vuelve a la pantalla de acceso.
- `Chat` coordina las listas, la conversación abierta y el historial. Envía datos a los componentes mediante props y recibe sus acciones mediante callbacks.
- `services/api.js` centraliza registro, login, usuarios, conversaciones e historial. Las solicitudes protegidas incluyen `Authorization: Bearer`.
- `useChatSocket` abre la conexión autenticada, confirma el envío con `message:send` y recibe `message:new`. Ambos resultados se combinan por ID.
- El historial carga los últimos 30 mensajes al abrir un chat y al restablecer la conexión. **Cargar mensajes anteriores** consulta `before` con el cursor devuelto por el backend.

La [matriz de pruebas](PRUEBAS.md) incluye las capturas de las dos sesiones, la recuperación del historial y los HTTP 403.
