import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { Forgot, ResetPassword, SignIn, SignUp } from '../features/auth/AuthPages';
import { MfaChallenge } from '../features/auth/Mfa';
import { Contacts } from '../features/contacts/Contacts';
import { Graveyard } from '../features/graveyard/Graveyard';
import { Templates } from '../features/templates/Templates';
import { Playbooks } from '../features/playbooks/Playbooks';
import { BookingSetup } from '../features/booking/BookingSetup';
import { PublicBooking } from '../features/booking/PublicBooking';
import { Products } from '../features/quotes/Products';
import { PublicQuote } from '../features/quotes/PublicQuote';
import { Tools } from '../features/tools/Tools';
import { Forms } from '../features/forms/Forms';
import { PublicForm } from '../features/forms/PublicForm';
import { Leads } from '../features/leads/Leads';
import { Pipeline } from '../features/pipeline/Pipeline';
import { Reports } from '../features/reports/Reports';
import { Overview } from '../features/overview/Overview';
import { Today } from '../features/today/Today';
import { Recap } from '../features/wins/Recap';
import { Wins } from '../features/wins/Wins';
import { Home, Start } from '../features/organisations/Home';
import { Team } from '../features/organisations/Team';
import { WorkspaceRoute } from '../features/organisations/WorkspaceRoute';
import { must, supabase } from '../lib/supabase';
import { Shell } from './Shell';
import { ActionForm, AuthLayout, Page, Panel } from './ui';

const INVITE = 'pending-invite';

function AcceptInvite({ token }: { token: string }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const clear = () => sessionStorage.removeItem(INVITE);
  return (
    <Panel title="You have been invited">
      <div className="space-y-3 px-6 pb-6">
      <ActionForm submit="Join workspace" action={async () => {
        const id = must(await supabase.rpc('accept_invitation', { p_token: token }));
        clear();
        await client.invalidateQueries();
        navigate(`/o/${id}`);
      }}><p>Join using the account you are signed in with.</p></ActionForm>
      <button type="button" className="btn btn-secondary w-full" onClick={() => { clear(); navigate('/'); }}>Not now</button>
      </div>
    </Panel>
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

  // Client forms, quotes and bookings need no account, whether or not someone is signed in
  if (location.pathname.startsWith('/q/')) return <Routes><Route path="/q/:token" element={<PublicQuote />} /></Routes>;
  if (location.pathname.startsWith('/b/')) return <Routes><Route path="/b/:token" element={<PublicBooking />} /></Routes>;
  if (location.pathname.startsWith('/f/')) return <Routes><Route path="/f/:token" element={<PublicForm />} /></Routes>;

  if (session === undefined) return <AuthLayout title="Loading…"><div className="h-11 animate-pulse rounded-full bg-canvas" /></AuthLayout>;
  if (!session) {
    return (
      <Routes>
        <Route path="/signup" element={<SignUp />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="*" element={<SignIn />} />
      </Routes>
    );
  }
  if (!level) return <AuthLayout title="Loading…"><div className="h-11 animate-pulse rounded-full bg-canvas" /></AuthLayout>;
  if (level.next === 'aal2' && level.current !== 'aal2') return <MfaChallenge onDone={() => void refreshLevel()} />;

  const userId = session.user.id;
  const invite = sessionStorage.getItem(INVITE);
  const gate = { userId, hasMfa: level.current === 'aal2', onMfa: () => void refreshLevel() };
  return (
    <Shell userId={userId} email={session.user.email ?? ''}>
      {invite && <Page><AcceptInvite token={invite} /></Page>}
      <Routes>
        <Route path="/" element={<Start userId={userId} />} />
        <Route path="/workspaces" element={<Page><Home userId={userId} /></Page>} />
        <Route path="/reset" element={<ResetPassword />} />
        <Route path="/o/:orgId" element={<WorkspaceRoute {...gate}>{(data) => <Overview {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/today" element={<WorkspaceRoute {...gate}>{(data) => <Today {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/leads" element={<WorkspaceRoute {...gate}>{(data) => <Leads {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/leads/:leadId" element={<WorkspaceRoute {...gate}>{(data) => <Leads {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/pipeline" element={<WorkspaceRoute {...gate}>{(data) => <Pipeline {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/wins" element={<WorkspaceRoute {...gate}>{(data) => <Wins {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/recap" element={<WorkspaceRoute {...gate}>{(data) => <Recap {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/forms" element={<WorkspaceRoute {...gate}>{(data) => <Forms {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/contacts" element={<WorkspaceRoute {...gate}>{(data) => <Contacts {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/reports" element={<WorkspaceRoute {...gate}>{(data) => <Reports {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/quick-shots" element={<WorkspaceRoute {...gate}>{(data) => <Templates {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/playbooks" element={<WorkspaceRoute {...gate}>{(data) => <Playbooks {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/price-list" element={<WorkspaceRoute {...gate}>{(data) => <Products {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/booking" element={<WorkspaceRoute {...gate}>{(data) => <BookingSetup {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/tools" element={<WorkspaceRoute {...gate}>{(data) => <Tools {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/graveyard" element={<WorkspaceRoute {...gate}>{(data) => <Graveyard {...data} />}</WorkspaceRoute>} />
        <Route path="/o/:orgId/team" element={<WorkspaceRoute {...gate}>{(data) => <Team {...data} />}</WorkspaceRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
