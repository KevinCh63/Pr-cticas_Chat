export default function ConnectionBadge({ connected, connectionError }) {
  return (
    <p className={`connection-badge${connected ? ' is-connected' : ''}`} role="status"
      title={connectionError || undefined}>
      <span aria-hidden="true" />
      {connected ? 'Chat conectado' : 'Chat desconectado'}
    </p>
  );
}
