import { useQuery } from '@tanstack/react-query';
import { LogOut, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useMatch, useNavigate } from 'react-router';
import { brand } from '../config/brand';
import { organisationsQuery } from '../features/organisations/queries';
import { SearchDialog } from '../features/search/SearchDialog';
import { must, supabase } from '../lib/supabase';
import { applyTheme, readTheme } from './theme';

const item = ({ isActive }: { isActive: boolean }) =>
  `flex h-10 items-center justify-between rounded-[10px] px-3 transition-colors ${isActive ? 'bg-ink font-medium text-surface' : 'hover:bg-active'}`;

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
      <div className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-line bg-surface px-3 md:hidden">
        <button type="button" aria-label="Open menu" className="icon-btn" onClick={() => setOpen(true)}><Menu size={20} /></button>
        <span className="font-semibold">{brand.name}</span>
        {orgId && <button type="button" aria-label="Search" className="icon-btn ml-auto" onClick={() => setSearching(true)}><Search size={18} /></button>}
      </div>
      {open && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-[232px] flex-col gap-0.5 overflow-y-auto bg-canvas px-4 py-6 md:visible md:translate-x-0 ${open ? '' : 'invisible -translate-x-full'}`}>
        <div className="flex items-center justify-between px-2.5 pb-6">
          <span className="text-xl font-semibold tracking-tight">{brand.name}</span>
          <button type="button" aria-label="Close menu" className="icon-btn md:hidden" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        {orgId && (
          <button type="button" onClick={() => setSearching(true)} className="mb-4 flex h-10 items-center justify-between rounded-[10px] bg-surface px-3 text-muted">
            <span className="flex items-center gap-2"><Search size={15} />Search</span><kbd className="font-sans text-xs">Ctrl K</kbd>
          </button>
        )}
        <nav className="flex flex-1 flex-col gap-0.5" onClick={() => setOpen(false)}>
          {orgId && <>
            <NavLink to={base} end className={item}>Today</NavLink>
            <NavLink to={`${base}/leads`} className={item}><span>Leads</span><span className="opacity-60">{count.data}</span></NavLink>
            <NavLink to={`${base}/pipeline`} className={item}>Pipeline</NavLink>
            <NavLink to={`${base}/contacts`} className={item}>Contacts</NavLink>
            <NavLink to={`${base}/reports`} className={item}>Reports</NavLink>
            <NavLink to={`${base}/team`} className={item}>Team</NavLink>
          </>}
        </nav>
        <select aria-label="Switch workspace" className="h-10 w-full rounded-[10px] bg-surface px-2 font-medium" value={orgId ?? ''}
          onChange={(e) => { setOpen(false); navigate(e.target.value ? `/o/${e.target.value}` : '/workspaces'); }}>
          <option value="">All workspaces</option>
          {orgs.data?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <p className="truncate px-2.5 pt-3 text-xs text-muted">{email}</p>
        <div className="flex justify-between">
          <button type="button" className="icon-btn" aria-label="Sign out" onClick={() => void supabase.auth.signOut()}><LogOut size={18} /></button>
          <button type="button" className="icon-btn" aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
            onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; applyTheme(next); setTheme(next); }}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </aside>
      <main>{children}</main>
      {searching && orgId && <SearchDialog orgId={orgId} userId={userId} onClose={() => setSearching(false)} />}
    </div>
  );
}
