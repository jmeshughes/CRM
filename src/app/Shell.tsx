import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, ChartColumn, Contact, FileText, Kanban, LayoutGrid, LogOut, Menu, Moon, Search, Sun, Trophy, Users, UsersRound, X, Zap } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useMatch, useNavigate } from 'react-router';
import { brand } from '../config/brand';
import { useStats } from '../features/deck/stats';
import { organisationsQuery } from '../features/organisations/queries';
import { SearchDialog } from '../features/search/SearchDialog';
import { must, supabase } from '../lib/supabase';
import { applyTheme, readTheme } from './theme';

const item = ({ isActive }: { isActive: boolean }) =>
  `flex h-9 short:h-7 shrink-0 items-center gap-3 rounded-full px-3 font-semibold transition-colors ${isActive ? 'bg-white text-navy' : 'hover:bg-white/10'}`;

/** Sidebar pages, grouped by what you are doing. Lists only pages that exist. */
const GROUPS = [
  { title: 'My day', pages: [['', 'Overview', LayoutGrid], ['today', 'Today', Zap], ['recap', 'Friday recap', CalendarCheck]] },
  { title: 'Sales', pages: [['leads', 'Leads', Users], ['pipeline', 'Pipeline', Kanban], ['contacts', 'Contacts', Contact], ['forms', 'Forms', FileText], ['reports', 'Reports', ChartColumn]] },
  { title: 'Team', pages: [['wins', 'Wins', Trophy], ['team', 'Members', UsersRound]] },
] as const;

export function Shell({ userId, email, children }: { userId: string; email: string; children: ReactNode }) {
  const navigate = useNavigate();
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
  return (
    <div className="min-h-dvh md:pl-[232px]">
      <div className="sticky top-0 z-10 flex h-14 items-center gap-2 bg-page px-3 text-white md:hidden">
        <button type="button" aria-label="Open menu" className="icon-btn text-white" onClick={() => setOpen(true)}><Menu size={20} /></button>
        <span className="text-xl font-extrabold">{brand.name}</span>
        {orgId && <span className="ml-auto flex gap-1.5 text-xs whitespace-nowrap"><span className="chip bg-coral">{stats.streak} day streak</span><span className="chip bg-cobalt text-white">{stats.points} pts</span></span>}
        {orgId && <button type="button" aria-label="Search" className="icon-btn text-white" onClick={() => setSearching(true)}><Search size={18} /></button>}
      </div>
      {open && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-[232px] flex-col bg-night px-3 py-4 text-white md:visible md:translate-x-0 ${open ? '' : 'invisible -translate-x-full'}`}>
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
        <nav aria-label="Main" className="mt-1 min-h-0 flex-1 overflow-y-auto" onClick={() => setOpen(false)}>
          {orgId ? GROUPS.map((group) => (
            <div key={group.title} role="group" aria-label={group.title} className="flex flex-col gap-0.5 pt-3 short:gap-0 short:pt-1.5">
              <p aria-hidden className="px-3 pb-1 text-xs text-muted-navy short:pb-0">{group.title}</p>
              {group.pages.map(([path, label, Icon]) => (
                <NavLink key={label} to={path ? `${base}/${path}` : base} end={!path} className={item}>
                  <Icon size={17} aria-hidden /><span className="flex-1">{label}</span>
                  {path === 'leads' && <span className="opacity-60">{count.data}</span>}
                </NavLink>
              ))}
            </div>
          )) : <NavLink to="/workspaces" className={item}>Workspaces</NavLink>}
        </nav>
        <div className="shrink-0 border-t border-white/15 pt-3">
          {orgId && <p className="flex items-center gap-3 rounded-2xl bg-coral px-3 py-2 text-navy"><b className="text-2xl leading-none font-extrabold">{stats.streak}</b><span className="text-sm font-semibold">working day streak</span></p>}
          <div className="flex items-center pt-1">
            <span className="min-w-0 flex-1 truncate px-3 text-xs text-muted-navy" title={email}>{email}</span>
            <button type="button" className="icon-btn text-muted-navy" aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
              onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; applyTheme(next); setTheme(next); }}>
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button type="button" className="icon-btn text-muted-navy" aria-label="Sign out" onClick={() => void supabase.auth.signOut()}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      <main className="overflow-x-clip">{children}</main>
      {searching && orgId && <SearchDialog orgId={orgId} userId={userId} onClose={() => setSearching(false)} />}
    </div>
  );
}
