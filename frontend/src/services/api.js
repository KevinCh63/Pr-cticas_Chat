export const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL?.trim() || 'http://localhost:3000')
  .replace(/\/+$/, '');

export async function api(path, { method = 'GET', token, body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${BACKEND_URL}/api${path}`, {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('No se pudo conectar con el servidor. Intenta de nuevo.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.details?.[0]?.message || data?.error || data?.message || `Error HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  if (data === null) throw new Error('El servidor devolvió una respuesta inesperada.');
  return data;
}
