import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, LogOut, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, useMatch } from 'react-router';
import { appName, must, supabase } from '../lib/supabase';
import { Mark } from './ui';

const item = ({ isActive }: { isActive: boolean }) =>
  `flex h-10 items-center gap-3 rounded-xl px-3 font-medium whitespace-nowrap ${isActive ? 'bg-canvas' : 'text-muted hover:text-ink'}`;

/** Sidebar on wide screens, top bar on phones. Lists only pages that exist. */
export function Shell({ userId, email, children }: { userId: string; email: string; children: ReactNode }) {
  const orgId = useMatch('/o/:orgId')?.params.orgId;
  const orgs = useQuery({
    queryKey: ['organisations', userId],
    queryFn: async () => must(await supabase.from('organisations').select('id,name').order('name')),
  });
  const current = orgs.data?.find((o) => o.id === orgId);
  return (
    <div className="min-h-dvh md:pl-64">
      <aside className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2 md:fixed md:inset-y-0 md:left-0 md:w-64 md:flex-col md:items-stretch md:border-r md:border-b-0 md:p-4">
        <div className="flex items-center gap-3 md:mb-6 md:px-1">
          <Mark small name={current?.name ?? appName} />
          <span className="hidden truncate font-semibold md:block">{current?.name ?? appName}</span>
        </div>
        <nav className="flex min-w-0 flex-1 gap-1 overflow-x-auto md:flex-col">
          <NavLink to="/" end className={item}><LayoutGrid size={18} />Workspaces</NavLink>
          {orgId && <NavLink to={`/o/${orgId}`} className={item}><Users size={18} />Team</NavLink>}
        </nav>
        <div className="md:border-t md:border-line md:pt-3">
          <p className="hidden truncate px-3 pb-1 text-sm text-muted md:block">{email}</p>
          <button type="button" aria-label="Sign out" className="flex h-10 w-full items-center gap-3 rounded-xl px-3 font-medium text-muted hover:text-ink" onClick={() => void supabase.auth.signOut()}>
            <LogOut size={18} /><span className="hidden md:inline">Sign out</span>
          </button>
        </div>
      </aside>
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-8 md:px-10 md:py-12">{children}</main>
    </div>
  );
}
