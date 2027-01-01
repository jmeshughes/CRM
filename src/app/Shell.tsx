import { useQuery } from '@tanstack/react-query';
import { LogOut, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useMatch, useNavigate } from 'react-router';
import { brand } from '../config/brand';
import { useStats } from '../features/deck/stats';
import { organisationsQuery } from '../features/organisations/queries';
import { SearchDialog } from '../features/search/SearchDialog';
import { must, supabase } from '../lib/supabase';
import { applyTheme, readTheme } from './theme';

const item = ({ isActive }: { isActive: boolean }) =>
  `flex h-11 shrink-0 items-center justify-between rounded-full px-4 font-semibold transition-colors ${isActive ? 'bg-white text-navy' : 'hover:bg-white/10'}`;

/** Sidebar navigation. Lists only pages that exist. */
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
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-[232px] flex-col gap-1 overflow-y-auto bg-night px-4 py-6 text-white md:visible md:translate-x-0 ${open ? '' : 'invisible -translate-x-full'}`}>
        <div className="flex items-center justify-between px-2.5 pb-6">
          <span className="text-3xl font-extrabold">{brand.name}</span>
          <button type="button" aria-label="Close menu" className="icon-btn text-white md:hidden" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        {orgId && (
          <button type="button" onClick={() => setSearching(true)} className="mb-3 flex h-11 shrink-0 items-center justify-between rounded-full bg-white/10 px-4 text-muted-navy">
            <span className="flex items-center gap-2"><Search size={15} />Search</span><kbd className="font-sans text-xs">Ctrl K</kbd>
          </button>
        )}
        <nav className="flex flex-col gap-1" onClick={() => setOpen(false)}>
          {orgId && <>
            <NavLink to={base} end className={item}>Overview</NavLink>
            <NavLink to={`${base}/today`} className={item}>Today</NavLink>
            <NavLink to={`${base}/pipeline`} className={item}>Pipeline</NavLink>
            <NavLink to={`${base}/wins`} className={item}>Wins</NavLink>
            <NavLink to={`${base}/recap`} className={item}>Friday recap</NavLink>
            <span aria-hidden className="mx-4 my-2 border-t border-white/15" />
            <NavLink to={`${base}/leads`} className={item}><span>Leads</span><span className="opacity-60">{count.data}</span></NavLink>
            <NavLink to={`${base}/contacts`} className={item}>Contacts</NavLink>
            <NavLink to={`${base}/forms`} className={item}>Forms</NavLink>
            <NavLink to={`${base}/reports`} className={item}>Reports</NavLink>
            <NavLink to={`${base}/team`} className={item}>Team</NavLink>
          </>}
        </nav>
        <div className="mt-auto pt-3">
          {orgId && <div className="rounded-3xl bg-coral p-4 text-navy"><p className="text-4xl leading-none font-extrabold">{stats.streak}</p><p className="font-semibold">working day streak</p></div>}
        </div>
        <select aria-label="Switch workspace" className="mt-2 h-11 w-full shrink-0 rounded-full bg-white px-3 font-semibold text-navy" value={orgId ?? ''}
          onChange={(e) => { setOpen(false); navigate(e.target.value ? `/o/${e.target.value}` : '/workspaces'); }}>
          <option value="">All workspaces</option>
          {orgs.data?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <p className="truncate px-3 pt-2 text-xs text-muted-navy">{email}</p>
        <div className="flex justify-between">
          <button type="button" className="icon-btn text-muted-navy" aria-label="Sign out" onClick={() => void supabase.auth.signOut()}><LogOut size={18} /></button>
          <button type="button" className="icon-btn text-muted-navy" aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
            onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; applyTheme(next); setTheme(next); }}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </aside>
      <main className="overflow-x-clip">{children}</main>
      {searching && orgId && <SearchDialog orgId={orgId} userId={userId} onClose={() => setSearching(false)} />}
    </div>
  );
}
