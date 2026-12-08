import { LogOut, MessageCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useChatSocket } from '../hooks/useChatSocket.js';
import { api } from '../services/api.js';
import Brand from './Brand.jsx';
import ConnectionBadge from './ConnectionBadge.jsx';
import ConversationSidebar, { conversationName } from './ConversationSidebar.jsx';
import MessageComposer from './MessageComposer.jsx';
import MessageList from './MessageList.jsx';

const EMPTY_MESSAGES = [];

function mergeMessages(previous, incoming) {
  const byId = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((first, second) => (
    first.createdAt.localeCompare(second.createdAt) || first.id.localeCompare(second.id)
  ));
}

export default function Chat({ session, onSignOut }) {
  const { user, token } = session;
  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState('');
  const [member, setMember] = useState('');
  const [messages, setMessages] = useState({});
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(true);
  const [creating, setCreating] = useState(false);
  const [sending, setSending] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [history, setHistory] = useState(null);
  const listsRequest = useRef(null);
  const historyRequest = useRef(null);

  const unauthorized = useCallback(() => {
    onSignOut('Tu sesión ya no está activa. Vuelve a iniciar sesión.');
  }, [onSignOut]);

  const report = useCallback((requestError) => {
    if (requestError.status === 401) unauthorized();
    else setError(requestError.message);
  }, [unauthorized]);

  const refreshLists = useCallback(async () => {
    listsRequest.current?.abort();
    const controller = new AbortController();
    listsRequest.current = controller;
    const options = { token, signal: controller.signal };
    setRefreshing(true);
    try {
      const [people, chats] = await Promise.all([api('/users?limit=100', options), api('/conversations', options)]);
      if (controller.signal.aborted) return;
      setUsers(people.users);
      setConversations(chats.conversations);
    } catch (requestError) {
      if (!controller.signal.aborted) report(requestError);
    } finally {
      if (!controller.signal.aborted) setRefreshing(false);
    }
  }, [token, report]);

  const addMessages = useCallback((id, incoming) => {
    setMessages((previous) => ({ ...previous, [id]: mergeMessages(previous[id] || EMPTY_MESSAGES, incoming) }));
  }, []);

  const receiveMessage = useCallback((message) => {
    addMessages(message.conversationId, [message]);
  }, [addMessages]);

  const { connected, connectionError, connectionCount, send } = useChatSocket(token, receiveMessage, unauthorized);
  const reconnects = Math.max(0, connectionCount - 1);

  useEffect(() => {
    refreshLists();
    return () => listsRequest.current?.abort();
  }, [refreshLists, reconnects]);

  useEffect(() => {
    if (!selected) return undefined;
    const controller = new AbortController();
    historyRequest.current = controller;
    setHistory({ id: selected, loading: true, nextCursor: null });
    api(`/conversations/${selected}/messages?limit=30`, { token, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        addMessages(selected, data.messages);
        setHistory({ id: selected, loading: false, nextCursor: data.nextCursor });
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return;
        setHistory({ id: selected, loading: false, nextCursor: null });
        report(requestError);
      });
    return () => controller.abort();
  }, [selected, token, addMessages, report, connectionCount, historyVersion]);

  const activeHistory = history?.id === selected ? history : null;

  async function loadOlder() {
    if (!activeHistory?.nextCursor || activeHistory.loading || activeHistory.loadingOlder) return;
    const { signal } = historyRequest.current;
    setHistory({ ...activeHistory, loadingOlder: true });
    try {
      const data = await api(`/conversations/${selected}/messages?limit=30&before=${activeHistory.nextCursor}`, { token, signal });
      if (signal.aborted) return;
      addMessages(selected, data.messages);
      setHistory({ ...activeHistory, nextCursor: data.nextCursor });
    } catch (requestError) {
      if (signal.aborted) return;
      setHistory(activeHistory);
      report(requestError);
    }
  }

  function select(id) {
    if (id === selected) return;
    setSelected(id);
    setDraft('');
    setError('');
  }

  async function create(event) {
    event.preventDefault();
    if (!member || creating || sending) return;
    setCreating(true);
    setError('');
    try {
      const { conversation } = await api('/conversations', { token, method: 'POST', body: { memberIds: [member] } });
      setConversations((previous) => [conversation, ...previous.filter((chat) => chat.id !== conversation.id)]);
      setMember('');
      select(conversation.id);
      refreshLists();
    } catch (requestError) {
      report(requestError);
    } finally {
      setCreating(false);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    const content = draft.trim();
    if (!selected || !content || !connected || sending || creating) return;

    setSending(true);
    setError('');
    try {
      receiveMessage(await send(selected, content));
      setDraft('');
    } catch (requestError) {
      report(requestError);
    } finally {
      setSending(false);
    }
  }

  const openConversation = conversations.find((chat) => chat.id === selected);
  const latestMessages = new Map(conversations.map((chat) => {
    const local = messages[chat.id]?.at(-1);
    const remote = chat.messages?.[0];
    return [chat.id, !remote || (local && local.createdAt >= remote.createdAt) ? local : remote];
  }));

  return (
    <main className="workspace">
      <header className="workspace-header">
        <Brand />
        <div className="account">
          <ConnectionBadge connected={connected} connectionError={connectionError} />
          <div className="account-user">
            <span className="account-avatar" aria-hidden="true">{Array.from(user.name)[0]?.toUpperCase()}</span>
            <strong className="truncate" title={user.name}>{user.name}</strong>
          </div>
          <button className="button button-quiet sign-out" type="button" onClick={() => onSignOut()}>
            <LogOut aria-hidden="true" size={16} />
            Cerrar sesión
          </button>
        </div>
      </header>

      {error && <p className="feedback is-error workspace-feedback" role="alert">{error}</p>}
      <div className="chat-frame">
        <ConversationSidebar users={users} conversations={conversations} userId={user.id} selected={selected}
          member={member} onMemberChange={setMember} onRefresh={() => { setError(''); refreshLists(); }}
          onCreate={create} onSelect={select} refreshing={refreshing} creating={creating} sending={sending}
          latestMessages={latestMessages} />

        <section className="chat-panel" aria-label="Chat">
          {openConversation ? (
            <>
              <div className="chat-heading">
                <span className="conversation-avatar" aria-hidden="true"><MessageCircle size={20} /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate">{conversationName(openConversation, user.id)}</h2>
                  <p>{openConversation.members.length} participantes</p>
                </div>
                <button className="icon-button" type="button" aria-label="Actualizar historial" title="Actualizar historial"
                  disabled={!activeHistory || activeHistory.loading} onClick={() => {
                    setError('');
                    setHistoryVersion((version) => version + 1);
                  }}>
                  <RefreshCw size={17} aria-hidden="true" />
                </button>
              </div>
              <MessageList key={selected} messages={messages[selected] || EMPTY_MESSAGES} userId={user.id}
                loading={!activeHistory || activeHistory.loading} loadingOlder={activeHistory?.loadingOlder}
                hasMore={Boolean(activeHistory?.nextCursor)} onLoadOlder={loadOlder} />
              <MessageComposer value={draft} onChange={setDraft} onSend={sendMessage}
                enabled={connected && !creating} sending={sending} />
            </>
          ) : (
            <div className="empty-chat">
              <span className="empty-mark"><MessageCircle aria-hidden="true" size={30} strokeWidth={1.7} /></span>
              <h2>Abre una conversación</h2>
              <p>Elige un chat de la lista o crea uno para empezar a conversar.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
