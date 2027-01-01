import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { Forgot, ResetPassword, SignIn, SignUp } from '../features/auth/AuthPages';
import { MfaChallenge } from '../features/auth/Mfa';
import { Home } from '../features/organisations/Home';
import { Workspace } from '../features/organisations/Workspace';
import { appName, must, supabase } from '../lib/supabase';
import { ActionForm, Card, Centred } from './ui';

const INVITE = 'pending-invite';

function AcceptInvite({ token }: { token: string }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const clear = () => sessionStorage.removeItem(INVITE);
  return (
    <Card title="You have been invited">
      <ActionForm submit="Join workspace" action={async () => {
        const id = must(await supabase.rpc('accept_invitation', { p_token: token }));
        clear();
        await client.invalidateQueries();
        navigate(`/o/${id}`);
      }}><p>Join using the account you are signed in with.</p></ActionForm>
      <button type="button" onClick={() => { clear(); navigate('/'); }}>Not now</button>
    </Card>
  );
}

export function App() {
  const location = useLocation();
  const client = useQueryClient();
  const [session, setSession] = useState<Session | null>();
  const [level, setLevel] = useState<{ current: string | null; next: string | null }>();

  // Keep an invitation token while the person signs in
  if (location.pathname === '/invite' && location.hash.length > 1) {
    sessionStorage.setItem(INVITE, location.hash.slice(1));
  }

  const refreshLevel = useCallback(async () => {
    const data = must(await supabase.auth.mfa.getAuthenticatorAssuranceLevel());
    setLevel({ current: data.currentLevel, next: data.nextLevel });
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'SIGNED_OUT') client.clear();
      // Deferred: Supabase calls must not run inside this callback
      if (next) setTimeout(() => void refreshLevel(), 0);
      else setLevel(undefined);
    });
    return () => data.subscription.unsubscribe();
  }, [client, refreshLevel]);

  if (session === undefined) return <Centred><p>Loading…</p></Centred>;
  if (!session) {
    return (
      <Routes>
        <Route path="/signup" element={<SignUp />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="*" element={<SignIn />} />
      </Routes>
    );
  }
  if (!level) return <Centred><p>Loading…</p></Centred>;
  if (level.next === 'aal2' && level.current !== 'aal2') return <MfaChallenge onDone={() => void refreshLevel()} />;

  const userId = session.user.id;
  const invite = sessionStorage.getItem(INVITE);
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
      <header className="flex items-center justify-between">
        <strong>{appName}</strong>
        <button type="button" onClick={() => void supabase.auth.signOut()}>Sign out</button>
      </header>
      {invite && <AcceptInvite token={invite} />}
      <Routes>
        <Route path="/" element={<Home userId={userId} />} />
        <Route path="/reset" element={<ResetPassword />} />
        <Route path="/o/:orgId" element={<Workspace userId={userId} hasMfa={level.current === 'aal2'} onMfa={() => void refreshLevel()} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
