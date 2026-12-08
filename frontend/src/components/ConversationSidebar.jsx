import { ChevronRight, RefreshCw, Plus, MessageSquare } from 'lucide-react';

const shortTime = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function conversationName(conversation, userId) {
  return conversation.title || conversation.members
    .filter((member) => member.userId !== userId)
    .map((member) => member.user.name).join(', ') || 'Conversación';
}

export default function ConversationSidebar({
  users, conversations, userId, selected, member, onMemberChange,
  onRefresh, onCreate, onSelect, refreshing, creating, sending, latestMessages,
}) {
  return (
    <aside className="sidebar" aria-labelledby="sidebar-heading">
      <div className="sidebar-top">
        <h1 id="sidebar-heading">Conversaciones</h1>
        <button className="text-button refresh-list" type="button" onClick={onRefresh} disabled={refreshing}>
          <RefreshCw className={refreshing ? 'animate-spin motion-reduce:animate-none' : undefined} aria-hidden="true" size={15} />
          Actualizar lista
        </button>
        <form className="new-conversation" onSubmit={onCreate}>
          <label className="field">Nuevo chat con
            <select name="member" value={member} onChange={(event) => onMemberChange(event.target.value)}
              required disabled={creating}>
              <option value="">Selecciona un usuario</option>
              {users.map((person) => (
                <option key={person.id} value={person.id}>{person.name} ({person.email})</option>
              ))}
            </select>
          </label>
          <button className="button button-primary w-full" disabled={!member || creating || sending}>
            <Plus aria-hidden="true" size={17} />
            {creating ? 'Creando…' : 'Crear conversación'}
          </button>
        </form>
      </div>

      <nav className="conversation-list" aria-label="Conversaciones">
        {!conversations.length && (
          <p className="sidebar-empty">{refreshing ? 'Cargando conversaciones…' : 'Aún no tienes conversaciones.'}</p>
        )}
        {conversations.map((conversation) => {
          const name = conversationName(conversation, userId);
          const latest = latestMessages.get(conversation.id) || conversation.messages?.[0];
          return (
            <button key={conversation.id} className="conversation-item" type="button"
              aria-pressed={conversation.id === selected} onClick={() => onSelect(conversation.id)} disabled={sending || creating}>
              <span className="conversation-avatar"><MessageSquare aria-hidden="true" size={18} /></span>
              <span className="min-w-0 flex-1">
                <span className="conversation-title truncate">{name}</span>
                <span className="conversation-preview truncate">{latest?.content ?? 'Sin mensajes todavía'}</span>
              </span>
              {latest ? (
                <time className="conversation-time" dateTime={latest.createdAt}>{shortTime.format(new Date(latest.createdAt))}</time>
              ) : <ChevronRight aria-hidden="true" size={16} />}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
