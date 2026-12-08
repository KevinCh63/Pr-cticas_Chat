import { useState } from 'react';
import { api } from '../services/api.js';
import Brand from './Brand.jsx';

export default function AuthForm({ onSession, notice }) {
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (registering && new TextEncoder().encode(body.password).length > 72) {
      setError('La contraseña no puede superar 72 bytes.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      onSession(await api(registering ? '/auth/register' : '/auth/login', { method: 'POST', body }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-card" aria-labelledby="auth-title">
        <Brand />
        <h1 id="auth-title">{registering ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
        {notice && <p className="feedback" role="status">{notice}</p>}
        <form className="grid gap-3" onSubmit={submit}>
          {registering && (
            <label className="field">Nombre
              <input name="name" autoComplete="name" minLength={2} maxLength={100} placeholder="Tu nombre" required />
            </label>
          )}
          <label className="field">Correo electrónico
            <input name="email" type="email" autoComplete="email" placeholder="tu@correo.com" required />
          </label>
          <label className="field">Contraseña
            <input name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'}
              minLength={registering ? 8 : undefined} placeholder={registering ? 'Mínimo 8 caracteres' : 'Tu contraseña'} required />
          </label>
          {error && <p role="alert" className="feedback is-error">{error}</p>}
          <button className="button button-primary auth-submit mt-2" disabled={busy}>
            {busy ? 'Enviando…' : 'Continuar'}
          </button>
        </form>
        <p className="auth-switch">
          {registering ? '¿Ya tienes cuenta?' : '¿Primera vez aquí?'}{' '}
          <button className="text-button" type="button" disabled={busy} onClick={() => {
            setRegistering(!registering);
            setError('');
          }}>
            {registering ? 'Ya tengo cuenta' : 'Crear una cuenta'}
          </button>
        </p>
      </section>
    </main>
  );
}
