import { useLayoutEffect, useRef } from 'react';

const dates = new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });
const times = new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export default function MessageList({ messages, userId, loading, loadingOlder, hasMore, onLoadOlder }) {
  const scrollRef = useRef(null);
  const previous = useRef({ firstId: null, height: 0 });
  const nearBottom = useRef(true);
  const firstId = messages[0]?.id;
  const lastId = messages.at(-1)?.id;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    const observer = new ResizeObserver(() => {
      if (nearBottom.current) element.scrollTop = element.scrollHeight;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    const { firstId: previousFirstId, height } = previous.current;
    if (previousFirstId && firstId !== previousFirstId) {
      element.scrollTop += element.scrollHeight - height;
    } else if (nearBottom.current) {
      element.scrollTop = element.scrollHeight;
    }
    previous.current = { firstId, height: element.scrollHeight };
  }, [firstId, lastId, hasMore]);

  let previousDate;
  return (
    <div ref={scrollRef} className="message-scroll" onScroll={(event) => {
      const element = event.currentTarget;
      nearBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight < 90;
    }}>
      <div className="message-content">
        {hasMore && (
          <button className="button button-quiet older-button" type="button" onClick={onLoadOlder} disabled={loadingOlder || loading}>
            {loadingOlder ? 'Cargando mensajes…' : 'Cargar mensajes anteriores'}
          </button>
        )}
        {loading && !messages.length && <p className="message-placeholder" role="status">Cargando historial…</p>}
        {!loading && !messages.length && <p className="message-placeholder">Todavía no hay mensajes.</p>}
        <ol className="message-list" aria-label="Historial de mensajes">
          {messages.map((message) => {
            const date = new Date(message.createdAt);
            const day = dates.format(date);
            const showDate = day !== previousDate;
            previousDate = day;
            const own = message.senderId === userId;

            return (
              <li className="message-row" key={message.id}>
                {showDate && <div className="date-divider"><span>{day}</span></div>}
                <article className={own ? 'message-bubble is-own' : 'message-bubble'}>
                  <header>
                    <strong>{own ? 'Tú' : message.sender?.name || 'Usuario'}</strong>
                    <time dateTime={message.createdAt}>{times.format(date)}</time>
                  </header>
                  <p>{message.content}</p>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
