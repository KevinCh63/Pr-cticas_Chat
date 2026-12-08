import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { BACKEND_URL } from '../services/api.js';

export function useChatSocket(token, onMessage, onUnauthorized) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState('');
  const [connectionCount, setConnectionCount] = useState(0);

  useEffect(() => {
    const socket = io(BACKEND_URL, { auth: { token }, autoConnect: false });
    socketRef.current = socket;
    let retry;

    socket.on('connect', () => {
      setConnected(true);
      setConnectionError('');
      setConnectionCount((count) => count + 1);
    });
    socket.on('disconnect', (reason) => {
      setConnected(false);
      if (reason === 'io server disconnect') onUnauthorized();
    });
    socket.on('connect_error', (error) => {
      if (error.message === 'No autorizado' || error.message === 'Usuario no encontrado') {
        onUnauthorized();
      } else {
        setConnectionError('Reconectando con el servidor…');
        if (!socket.active) retry = setTimeout(() => socket.connect(), 2000);
      }
    });
    socket.on('message:new', onMessage);
    socket.connect();

    return () => {
      clearTimeout(retry);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, onMessage, onUnauthorized]);

  async function send(conversationId, content) {
    const socket = socketRef.current;
    if (!socket?.connected) throw new Error('El chat está desconectado.');

    const result = await socket.timeout(5000)
      .emitWithAck('message:send', { conversationId, content })
      .catch(() => {
        throw new Error('No llegó la confirmación. Actualiza el historial antes de reenviar.');
      });
    if (!result?.ok || !result.message) {
      throw new Error(result?.error || 'El servidor rechazó el mensaje.');
    }
    return result.message;
  }

  return { connected, connectionError, connectionCount, send };
}
