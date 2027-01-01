import { Celebration } from '../features/fun/Celebration';
import { useQuery } from '@tanstack/react-query';
import { Columns3, LayoutGrid, LogOut, Menu, Moon, Search, Settings, Sun, Trophy, Users, Wrench, X, Zap } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useMatch, useNavigate } from 'react-router';
import { brand } from '../config/brand';
import { useStats } from '../features/deck/stats';
import { organisationsQuery } from '../features/organisations/queries';
import { Reminders } from '../features/reminders/Reminders';
import { QuoteWatcher } from '../features/quotes/QuoteWatcher';
import { QUOTES } from '../config/features';
import { SearchDialog } from '../features/search/SearchDialog';
import { must, supabase } from '../lib/supabase';
import { applyTheme, readTheme } from './theme';

/** Daily places, then everything else on one page where each thing explains itself. */
const SECTIONS = [
  { label: 'Overview', icon: LayoutGrid, path: '', also: [] },
  { label: 'Today', icon: Zap, path: 'today', also: [] },
  { label: 'Leads', icon: Users, path: 'leads', also: [] },
  { label: 'Pipeline', icon: Columns3, path: 'pipeline', also: [] },
  { label: 'Team', icon: Trophy, path: 'wins', also: [] },
  { label: 'Tools', icon: Wrench, path: 'tools', also: ['forms', 'booking', 'quick-shots', 'playbooks', 'price-list', 'reports', 'graveyard', 'recap', 'contacts'] },
] as const;

export function Shell({ userId, email, children }: { userId: string; email: string; children: ReactNode }) {
  const navigate = useNavigate();
  const page = useMatch('/o/:orgId/:page/*')?.params.page ?? '';
  const orgId = useMatch('/o/:orgId/*')?.params.orgId;
  const orgs = useQuery(organisationsQuery(userId));
  const count = useQuery({
    queryKey: ['lead-count', orgId, userId],
    enabled: !!orgId,
    queryFn: async () => {
      const result = await supabase.from('opportunities').select('id', { count: 'exact', head: true })
        .eq('organisation_id', orgId!).is('archived_at', null).is('closed_at', null);
      must({ ...result, data: true });
      return result.count ?? 0;
    },
  });
  const timezone = orgs.data?.find((o) => o.id === orgId)?.timezone ?? 'Europe/London';
  const stats = useStats(orgId, userId, timezone);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (orgId && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [orgId]);

  const base = `/o/${orgId}`;
  const href = (path: string) => (path ? `${base}/${path}` : base);
  const section = orgId ? SECTIONS.find((x) => x.path === page || (x.also as readonly string[]).includes(page)) : undefined;
  /** a page opened from Tools has a way back */
  const inTools = section?.label === 'Tools' && page !== 'tools';
  return (
    <div className="min-h-dvh md:pl-[14.5rem]">
      <div className="sticky top-0 z-10 flex h-14 items-center gap-2 bg-page px-3 text-white md:hidden">
        <button type="button" aria-label="Open menu" className="icon-btn text-white" onClick={() => setOpen(true)}><Menu size={20} /></button>
        <span className="text-xl font-extrabold">{brand.name}</span>
        {orgId && <span className="ml-auto flex gap-1.5 text-xs whitespace-nowrap"><span className="chip bg-coral">{stats.streak} day streak</span><span className="chip bg-cobalt text-white">{stats.points} pts</span></span>}
        {orgId && <button type="button" aria-label="Search" className="icon-btn text-white" onClick={() => setSearching(true)}><Search size={18} /></button>}
      </div>
      {open && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-[14.5rem] flex-col bg-night px-3 py-4 text-white md:visible md:translate-x-0 ${open ? '' : 'invisible -translate-x-full'}`}>
        <div className="flex items-center justify-between px-3 pb-3">
          <span className="text-3xl font-extrabold">{brand.name}</span>
          <button type="button" aria-label="Close menu" className="icon-btn text-white md:hidden" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        {orgId && <>
          <select aria-label="Switch workspace" className="h-10 w-full shrink-0 rounded-full bg-white px-3 font-semibold text-navy" value={orgId}
            onChange={(e) => { setOpen(false); navigate(e.target.value ? `/o/${e.target.value}` : '/workspaces'); }}>
            {orgs.data?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            <option value="">All workspaces</option>
          </select>
          <button type="button" onClick={() => setSearching(true)} className="mt-2 flex h-10 shrink-0 items-center justify-between rounded-full bg-white/10 px-3 text-muted-navy">
            <span className="flex items-center gap-3"><Search size={16} />Search</span><kbd className="font-sans text-xs">Ctrl K</kbd>
          </button>
        </>}
        <nav aria-label="Main" className="mt-4 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto" onClick={() => setOpen(false)}>
          {orgId ? SECTIONS.map(({ label, icon: Icon, path }) => {
            const here = section?.label === label;
            return (
              <Link key={label} to={href(path)} aria-current={here ? 'page' : undefined}
                className={`flex h-12 shrink-0 items-center gap-3 rounded-full px-4 text-lg font-semibold transition-colors ${here ? 'bg-white text-navy' : 'hover:bg-white/10'}`}>
                <Icon size={20} aria-hidden /><span className="flex-1">{label}</span>
                {label === 'Leads' && <span className="text-sm opacity-60">{count.data}</span>}
              </Link>
            );
          }) : <Link className="rounded-full px-4 py-3 font-semibold hover:bg-white/10" to="/workspaces">Workspaces</Link>}
        </nav>
        <div className="shrink-0 border-t border-white/15 pt-3">
          {orgId && <p className="flex items-center gap-3 rounded-2xl bg-coral px-3 py-2 text-navy"><b className="text-2xl leading-none font-extrabold">{stats.streak}</b><span className="text-sm font-semibold">working day streak</span></p>}
          <div className="flex items-center pt-1">
            <span className="min-w-0 flex-1 truncate px-3 text-xs text-muted-navy" title={email}>{email}</span>
            {orgId && <NavLink to={`${base}/team`} aria-label="Members and settings" title="Members and settings" onClick={() => setOpen(false)}
              className={({ isActive }) => `icon-btn ${isActive ? 'bg-white text-navy' : 'text-muted-navy'}`}><Settings size={17} /></NavLink>}
            <button type="button" className="icon-btn text-muted-navy" aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
              onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; applyTheme(next); setTheme(next); }}>
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button type="button" className="icon-btn text-muted-navy" aria-label="Sign out" onClick={() => void supabase.auth.signOut()}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      <Celebration />
      {QUOTES && orgId && <QuoteWatcher key={`quotes-${orgId}`} orgId={orgId} userId={userId} currency={orgs.data?.find((o) => o.id === orgId)?.currency ?? 'GBP'} />}
      {orgId && <Reminders key={orgId} orgId={orgId} userId={userId} timezone={timezone} />}
      <main className={`overflow-x-clip ${inTools ? '[--tabs:3.5rem]' : ''}`}>
        {inTools && (
          <div className="flex h-14 items-end px-3 md:px-4">
            <Link to={href('tools')} className="flex h-10 items-center rounded-full bg-lime px-4 font-semibold text-navy">← All tools</Link>
          </div>
        )}
        {children}
      </main>
      {searching && orgId && <SearchDialog orgId={orgId} userId={userId} onClose={() => setSearching(false)} />}
    </div>
  );
}
