import { useQuery } from '@tanstack/react-query';
import { Building2, ChevronDown, Contact, LayoutDashboard, ListChecks, Target, LogOut, Menu, Moon, Sun, Users, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useMatch, useNavigate } from 'react-router';
import { brand } from '../config/brand';
import { organisationsQuery } from '../features/organisations/queries';
import { supabase } from '../lib/supabase';
import { applyTheme, readTheme } from './theme';
import { Mark } from './ui';

const item = ({ isActive }: { isActive: boolean }) =>
  `flex h-[52px] items-center gap-4 rounded-lg px-4 font-medium ${isActive ? 'bg-active text-ink' : 'text-muted hover:text-ink'}`;

const Label = ({ children }: { children: ReactNode }) => (
  <p className="px-4 pt-8 pb-3 text-[11px] font-medium tracking-[0.18em] text-muted uppercase">{children}</p>
);

/** Sidebar and top bar. Lists only pages that exist. */
export function Shell({ userId, email, children }: { userId: string; email: string; children: ReactNode }) {
  const navigate = useNavigate();
  const orgId = useMatch('/o/:orgId/*')?.params.orgId;
  const orgs = useQuery(organisationsQuery(userId));
  const current = orgs.data?.find((o) => o.id === orgId);
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(readTheme);
  const close = () => setOpen(false);

  return (
    <div className="min-h-dvh md:pl-[280px]">
      {open && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={close} />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-[280px] flex-col overflow-y-auto border-r border-line bg-surface p-[18px] md:visible md:translate-x-0 ${open ? '' : 'invisible -translate-x-full'}`}>
        <div className="flex items-center gap-3 px-2.5 pt-3">
          <Mark />
          <span className="text-xl font-semibold tracking-tight">{brand.name}</span>
          <button type="button" aria-label="Close menu" className="icon-btn ml-auto md:hidden" onClick={close}><X size={20} /></button>
        </div>
        <nav className="flex-1" onClick={close}>
          <Label>Workspace</Label>
          {orgId && <NavLink to={`/o/${orgId}`} end className={item}><LayoutDashboard size={20} />Overview</NavLink>}
          {orgId && <NavLink to={`/o/${orgId}/leads`} className={item}><Target size={20} />Leads</NavLink>}
          {orgId && <NavLink to={`/o/${orgId}/contacts`} className={item}><Contact size={20} />Contacts</NavLink>}
          {orgId && <NavLink to={`/o/${orgId}/work`} className={item}><ListChecks size={20} />My work</NavLink>}
          {orgId && <NavLink to={`/o/${orgId}/team`} className={item}><Users size={20} />Team</NavLink>}
          <NavLink to="/workspaces" className={item}><Building2 size={20} />Workspaces</NavLink>
        </nav>
        <div className="border-t border-line pt-3">
          <p className="truncate px-4 pb-1 text-sm text-muted">{email}</p>
          <button type="button" className="flex h-11 w-full items-center gap-4 rounded-lg px-4 font-medium text-muted hover:text-ink" onClick={() => void supabase.auth.signOut()}>
            <LogOut size={20} />Sign out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-10 grid h-[86px] grid-cols-[40px_1fr_40px] items-center gap-3 border-b border-line bg-canvas px-4 md:px-11">
        <button type="button" aria-label="Open menu" className="icon-btn md:invisible" onClick={() => setOpen(true)}><Menu size={22} /></button>
        <div className="relative mx-auto flex h-12 max-w-full items-center rounded-full bg-surface shadow-[0_2px_14px_rgba(0,0,0,0.06)]">
          <Building2 size={18} className="pointer-events-none absolute left-5 text-muted" />
          <select aria-label="Switch workspace" className="h-full max-w-full appearance-none truncate rounded-full bg-transparent pr-11 pl-12 font-semibold"
            value={current?.id ?? ''} onChange={(e) => navigate(e.target.value ? `/o/${e.target.value}` : '/workspaces')}>
            <option value="">All workspaces</option>
            {orgs.data?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute right-4 text-muted" />
        </div>
        <button type="button" className="icon-btn" aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
          onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; applyTheme(next); setTheme(next); }}>
          {theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
        </button>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-8 px-4 py-10 md:px-11 md:py-14">{children}</main>
    </div>
  );
}
