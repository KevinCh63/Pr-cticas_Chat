# Pruebas de integración de LABORATORIO CHAT

Pruebas ejecutadas el 8 de diciembre de 2026 en dos contextos independientes de Microsoft Edge, conectados al backend real y a PostgreSQL local. Para reproducir el flujo, sigue la [demostración del proyecto](../README.md#demostración).

| Prueba | Resultado observado | Evidencia |
| --- | --- | --- |
| Registro y sesión | Ana y Luis se registraron, cerraron sesión y volvieron a entrar. Cada ventana conservó su propia cuenta. Una contraseña incorrecta mostró el error del backend. | [Dos ventanas](evidencias/dos-ventanas.png) |
| Envío bidireccional | Cada participante vio ambos mensajes sin recargar y una sola vez por mensaje. | [Dos ventanas](evidencias/dos-ventanas.png) |
| Persistencia | Tras reiniciar el backend, la API devolvió los tres mensajes previos en orden. Al recargar las páginas, ambas recuperaron la sesión y el historial. | [Historial recuperado](evidencias/historial-reconectado.png) |
| Reconexión | Luis envió un mensaje mientras Ana estaba sin conexión. Ana recuperó el mensaje mediante una consulta REST HTTP 200 al reconectar. | [Historial recuperado](evidencias/historial-reconectado.png) |
| Acceso ajeno | Las solicitudes GET y POST de una tercera cuenta respondieron HTTP 403. El historial de los participantes conservó los mismos cuatro mensajes. | [Respuestas HTTP](evidencias/acceso-ajeno-403.png) |
| Diseño adaptable | Con un ancho de 390 px, los paneles se apilaron y el compositor quedó accesible sin desplazamiento horizontal. | [Vista móvil](evidencias/vista-movil.png) |
| Entrada vacía | El botón Enviar quedó deshabilitado con solo espacios. | Comprobación en el navegador y en `bun run verify:socket`. |
| Cruce REST y Socket.IO | Un POST al backend devolvió 201. El segundo navegador recibió el mensaje en tiempo real sin recargar. | [Historial recuperado](evidencias/historial-reconectado.png) |
| Paginación | El chat mostró los últimos 30 mensajes. **Cargar mensajes anteriores** añadió los otros cuatro y conservó los 34 IDs únicos. | Comprobación en el navegador. |
| Compilación | `bun --bun run build` terminó correctamente y creó `dist/`. | Comando ejecutado en `frontend/`. |

## Recorrido de un mensaje

REST gestiona la sesión, el descubrimiento de usuarios, la creación de conversaciones y el historial. `Chat` recibe las acciones de sus componentes y pasa el estado visible mediante props. Al enviar, `useChatSocket` emite `message:send`. El servidor verifica al usuario, guarda el mensaje en PostgreSQL y emite `message:new` a los participantes. La confirmación y el evento pueden llegar al mismo navegador. El cliente combina ambos por `message.id`, de modo que cada mensaje aparezca una sola vez.
