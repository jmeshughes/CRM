import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { ActionForm, Alert, Field, Mark, Section } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';

export function Home({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const orgs = useQuery({
    queryKey: ['organisations', userId],
    queryFn: async () => must(await supabase.from('organisations').select('id,name').order('name')),
  });
  return (
    <>
      <h1 className="text-[34px] leading-tight font-semibold tracking-tight">Workspaces</h1>
      <Section title="Your businesses">
        {orgs.isPending && <div className="m-4 h-8 animate-pulse rounded-lg bg-canvas" />}
        {orgs.error && <div className="p-4"><Alert>{orgs.error.message}</Alert></div>}
        {orgs.data?.length === 0 && <p className="p-4 text-muted">No workspaces yet. Create one below, or open an invitation link.</p>}
        <ul className="divide-y divide-line">
          {orgs.data?.map((o) => (
            <li key={o.id}>
              <Link to={`/o/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas/60">
                <Mark small name={o.name} />
                <span className="flex-1 font-medium">{o.name}</span>
                <ChevronRight size={18} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Create a workspace">
        <div className="p-4">
          <ActionForm submit="Create workspace" action={async (d) => {
            const id = must(await supabase.rpc('create_organisation', { p_name: String(d.get('name')) }));
            await client.invalidateQueries();
            navigate(`/o/${id}`);
          }}>
            <Field label="Business name" name="name" maxLength={120} />
          </ActionForm>
        </div>
      </Section>
    </>
  );
}
