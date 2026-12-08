# Chat en tiempo real con arquitectura MVC

Backend de laboratorio construido con Bun, Express 5, Socket.IO, PostgreSQL y Prisma 7. REST y Socket.IO comparten los servicios de conversación y mensajes. Las respuestas son JSON; el modelo persistente se define en `prisma/schema.prisma` y se accede mediante Prisma desde los servicios.

## Requisitos

- Bun 1.4 o compatible
- Docker con Compose o una instancia PostgreSQL local
- Node.js no es requerido para ejecutar la aplicación

## Configuración e inicio

Desde esta carpeta (`backend/`):

```sh
bun install
Copy-Item .env.example .env
```

En `.env`, sustituye `JWT_SECRET` por una clave aleatoria de al menos 32 caracteres. Luego inicia PostgreSQL y crea las tablas:

```sh
docker compose up -d
docker compose ps
bunx --bun prisma migrate deploy
bun run db:generate
bun run dev
```

El servidor HTTP y Socket.IO comparten `http://localhost:3000`. La base de datos se publica en `localhost:5433`. `GET /api/health` verifica la conexión con PostgreSQL.

Con PostgreSQL local, configura `DATABASE_URL` en `.env` y ejecuta los comandos desde `migrate deploy`. Para iniciar el cliente React, consulta el [README del frontend](../frontend/README.md).

## API principal

- `POST /api/auth/register` — `{ "name", "email", "password" }`; responde 201 con usuario público y token.
- `POST /api/auth/login` — `{ "email", "password" }`; responde usuario público y token.
- `GET /api/users?limit=50` — requiere `Authorization: Bearer TOKEN`; lista otros usuarios.
- `POST /api/conversations` — requiere token; `{ "title": "...", "memberIds": ["UUID"] }`.
- `GET /api/conversations` — lista conversaciones del usuario autenticado.
- `GET /api/conversations/:id/messages?limit=30&before=UUID` — historial paginado.
- `POST /api/conversations/:id/messages` — `{ "content": "..." }`; guarda y emite `message:new`.

Socket.IO recibe `auth: { token }`. Envía `message:send` con `{ conversationId, content }`; la confirmación contiene `{ ok, message }`. Todos los participantes conectados reciben `message:new` después de guardar el mensaje. El token vence a las ocho horas y el socket se desconecta al expirar.

## Demostración con dos clientes

1. Registra dos usuarios con `POST /api/auth/register` y guarda sus tokens.
2. Con el token del primer usuario crea una conversación, incluyendo el ID del segundo como miembro; guarda el ID de conversación.
3. En dos terminales ejecuta:

```sh
bun run test:chat "TOKEN_USUARIO_1" "ID_CONVERSACION"
bun run test:chat "TOKEN_USUARIO_2" "ID_CONVERSACION"
```

4. Escribe mensajes en ambas terminales. El historial se puede recuperar por REST si un cliente se desconecta.

## Entrega y comprobación

Con el servidor iniciado, `bun run verify:socket` crea tres cuentas de prueba y comprueba registro, login, permisos, seis envíos bidireccionales, emisión por REST, reconexión y paginación. Los resultados y evidencias figuran en el [informe del backend](INFORME.md) y la [matriz del frontend](../frontend/PRUEBAS.md).

### Análisis

1. REST registra usuarios, autentica, descubre usuarios, crea conversaciones y consulta o crea mensajes. Socket.IO entrega mensajes en tiempo real y confirma el envío.
2. El mensaje se guarda primero para que el historial sea la fuente persistente aunque falle la entrega del evento.
3. `senderId` proviene del JWT validado; aceptar ese dato del cuerpo permitiría suplantar a otro usuario.
4. `requireMembership` comprueba la relación usuario-conversación antes de leer o crear mensajes, tanto desde REST como desde Socket.IO.
5. Si se guardó pero no llegó la confirmación, reintentar podría duplicar el mensaje; se consulta el historial antes de reenviar. No hay idempotencia implementada.
6. Tras reconectar, el cliente consulta el historial paginado por REST usando `before` para recuperar mensajes no recibidos.

## Seguridad y alcance

`.env` y `node_modules/` están excluidos de Git. Comparte `.env.example`, nunca tokens ni contraseñas personales. El alcance es local y de una sola instancia; no incluye despliegue, escalado distribuido, adjuntos, lectura ni recuperación automática de eventos.
