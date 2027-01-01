import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router';
import { ActionForm, Alert, Avatar, Field, PageHeader, Panel, Skeleton } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import { organisationsQuery } from './queries';

export function Home({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const orgs = useQuery(organisationsQuery(userId));
  return (
    <>
      <PageHeader title="Workspaces" subtitle="Each business has its own private workspace." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title="Your businesses">
          {orgs.isPending && <Skeleton />}
          {orgs.error && <div className="px-6 pb-6"><Alert>{orgs.error.message}</Alert></div>}
          {orgs.data?.length === 0 && <p className="px-6 pb-6 text-muted">No workspaces yet. Create one, or open an invitation link.</p>}
          <ul className="divide-y divide-line border-t border-line">
            {orgs.data?.map((o) => (
              <li key={o.id}>
                <Link to={`/o/${o.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-active">
                  <Avatar name={o.name} /><span className="flex-1 font-medium">{o.name}</span><ChevronRight size={18} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Create a workspace">
          <div className="px-6 pb-6">
            <ActionForm submit="Create workspace" action={async (d) => {
              const id = must(await supabase.rpc('create_organisation', { p_name: String(d.get('name')) }));
              await client.invalidateQueries();
              navigate(`/o/${id}`);
            }}>
              <Field label="Business name" name="name" maxLength={120} />
            </ActionForm>
          </div>
        </Panel>
      </div>
    </>
  );
}

/** "/" opens your first workspace, or the create screen if you have none. */
export function Start({ userId }: { userId: string }) {
  const orgs = useQuery(organisationsQuery(userId));
  if (orgs.isPending) return <div className="h-40 animate-pulse rounded-xl bg-active" />;
  const first = orgs.data?.[0];
  return <Navigate to={first ? `/o/${first.id}` : '/workspaces'} replace />;
}
