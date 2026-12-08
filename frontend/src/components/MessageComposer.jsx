import { Send } from 'lucide-react';

export default function MessageComposer({ value, onChange, onSend, enabled, sending }) {
  return (
    <form className="composer" onSubmit={onSend}>
      <div className="composer-inner">
        <label className="sr-only" htmlFor="message-input">Mensaje</label>
        <input id="message-input" value={value} placeholder="Escribe un mensaje…" maxLength={4000}
          readOnly={sending} autoComplete="off" onChange={(event) => onChange(event.target.value)} />
        <button className="button button-primary" disabled={!enabled || sending || !value.trim()}>
          <span>{sending ? 'Enviando…' : 'Enviar'}</span>
          <Send aria-hidden="true" size={16} />
        </button>
      </div>
    </form>
  );
}
