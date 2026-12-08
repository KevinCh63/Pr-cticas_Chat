import { useCallback, useState } from 'react';
import AuthForm from './components/AuthForm.jsx';
import Chat from './components/Chat.jsx';

const SESSION_KEY = 'trama-session';

function readSession() {
  try {
    const value = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    return value?.user?.id && value?.token ? value : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState(readSession);
  const [notice, setNotice] = useState('');

  function signIn(value) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(value));
    setNotice('');
    setSession(value);
  }

  const signOut = useCallback((notice = '') => {
    sessionStorage.removeItem(SESSION_KEY);
    setNotice(notice);
    setSession(null);
  }, []);

  return session ? (
    <Chat
      session={session}
      onSignOut={signOut}
    />
  ) : <AuthForm onSession={signIn} notice={notice} />;
}
