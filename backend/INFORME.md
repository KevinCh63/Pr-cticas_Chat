# Informe breve — Chat en tiempo real

**Integrante(s):** ____________________  **Curso:** ____________________  **Pruebas ejecutadas el 8 de diciembre de 2026**

## Matriz de pruebas

La prueba se ejecutó con Bun, el servidor Express y Socket.IO, Prisma 7 y una base PostgreSQL local. Con el backend iniciado se reproduce con `bun run verify:socket`.

| Prueba | Esperado | Resultado real / evidencia |
| --- | --- | --- |
| Registro y login | 201 y 200, con usuario público | 201 y 200. El usuario devuelto contiene `id`, `name` y `email`. |
| Correo duplicado y contraseña incorrecta | 409 y 401 | 409 al repetir el correo y 401 al enviar una contraseña incorrecta. |
| Token ausente o inválido | 401 REST y rechazo Socket.IO | REST respondió 401 en ambos casos. Socket.IO respondió `No autorizado`. |
| Mensaje vacío | Rechazo sin inserción | REST devolvió 400 y Socket.IO devolvió `ok: false`. El historial siguió vacío. |
| Envío bidireccional | Ambos clientes reciben los mensajes | Cada cuenta envió tres mensajes y cada cliente recibió los seis IDs, una vez cada uno. |
| Envío desde REST | Cliente conectado recibe `message:new` | El POST devolvió 201 y ambos clientes recibieron el mismo ID por Socket.IO. |
| Usuario ajeno | 403 o rechazo por Socket.IO, sin inserción | GET y POST respondieron 403. Socket.IO rechazó el envío y el tercer cliente no recibió eventos. [Captura](../frontend/evidencias/acceso-ajeno-403.png) |
| Persistencia | Historial disponible tras reiniciar el backend | Los tres mensajes anteriores al reinicio siguieron disponibles en el historial. [Matriz del navegador](../frontend/PRUEBAS.md) |
| Paginación (`limit=2`) | Página anterior sin IDs repetidos | Dos páginas de dos registros devolvieron cuatro IDs distintos. |
| Desconexión | Historial recupera mensajes que no llegaron por socket | El mensaje enviado durante la desconexión apareció al reconectar y volver a consultar REST. [Captura](../frontend/evidencias/historial-reconectado.png) |

## Análisis

1. REST cubre registro, inicio de sesión, descubrimiento de usuarios, gestión de conversaciones y consulta/envío de mensajes. Socket.IO cubre entrega y confirmación de mensajes en tiempo real.
2. Persistir antes de emitir conserva el mensaje aun cuando un cliente esté desconectado o falle la entrega.
3. El ID del emisor se obtiene del JWT verificado para impedir la suplantación de identidad mediante el cuerpo de la petición.
4. `requireMembership` verifica el participante antes de leer o crear mensajes; la misma regla se ejecuta para REST y Socket.IO.
5. Si la base guardó el mensaje pero no llegó el callback, un reintento puede duplicarlo. El cliente debe consultar el historial antes de reenviar; no se implementó clave de idempotencia.
6. El cliente recupera mensajes no recibidos consultando el historial paginado por REST después de reconectarse.

## Evidencias

Las capturas del intercambio y la recuperación están en la [matriz del frontend](../frontend/PRUEBAS.md). La [colección de Postman](postman/Chat%20API.postman_collection.json) incluye las solicitudes para repetir las comprobaciones HTTP.
