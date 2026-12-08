# LABORATORIO CHAT

Cliente React, Vite y Tailwind CSS 4 integrado con la API Express, Socket.IO, Prisma y PostgreSQL del laboratorio. [Guías del laboratorio](https://github.com/yanditv/sockets-backend-chat)

## Inicio local

Requisitos: Bun y PostgreSQL. Puedes ejecutar PostgreSQL con Docker Compose o configurar una instancia local en `backend/.env`.

Desde `backend/`, en PowerShell:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
bun install --frozen-lockfile
```

En una instalación nueva, cambia `JWT_SECRET` en `.env` por una clave aleatoria de al menos 32 caracteres. Si usas Docker, el `DATABASE_URL` del ejemplo apunta al puerto `5433`. Inicia PostgreSQL con el `compose.yaml` de `backend/` y aplica la migración cuando figure como saludable:

```powershell
docker compose up -d
docker compose ps
bunx --bun prisma migrate deploy
bun run db:generate
bun run dev
```

Con PostgreSQL instalado localmente, arranca esa instancia, apunta `DATABASE_URL` a una base existente y ejecuta desde `migrate deploy`. La [ruta de salud](http://localhost:3000/api/health) debe devolver `status: "ok"` y `database: "connected"`.

En otra terminal, desde `frontend/`:

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
bun install --frozen-lockfile
bun --bun run dev
```

Abre [LABORATORIO CHAT en localhost](http://localhost:5173). Si cambias las direcciones predeterminadas, configura `CLIENT_ORIGIN` en el backend con el origen exacto de Vite y `VITE_BACKEND_URL` en el frontend con la URL del backend sin `/api`.

## Demostración

1. Registra dos cuentas en ventanas independientes, por ejemplo Ana en una ventana normal y Luis en una privada.
2. En la ventana de Ana, pulsa **Actualizar lista**, elige a Luis y crea la conversación. En la ventana de Luis, actualiza la lista y abre el chat con Ana.
3. Envía un mensaje desde cada ventana. Recarga una página y vuelve a abrir la conversación para recuperar el historial.
4. Para comprobar la reconexión, deja el chat abierto, desconecta una ventana y envía un mensaje desde la otra. Al reconectar, la primera ventana vuelve a consultar el historial.

| Entrega | Archivo |
| --- | --- |
| Frontend y compilación | [frontend/README.md](frontend/README.md) |
| Backend y cliente de terminal | [backend/README.md](backend/README.md) |
| Pruebas integradas y capturas | [frontend/PRUEBAS.md](frontend/PRUEBAS.md) |
| Informe técnico | [backend/INFORME.md](backend/INFORME.md) |
| Informe final del backend | [Informe Backend Laboratorio Chat.docx](informes/Informe%20Backend%20Laboratorio%20Chat.docx) |
| Informe final del frontend | [Informe Frontend Laboratorio Chat.docx](informes/Informe%20Frontend%20Laboratorio%20Chat.docx) |
| Postman para pruebas manuales | [Chat API.postman_collection.json](backend/postman/Chat%20API.postman_collection.json) |
| Postman con comprobaciones automatizadas | [Chat API pruebas.postman_collection.json](backend/postman/Chat%20API%20pruebas.postman_collection.json) |
