import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { ActionForm, Card, Field } from '../../app/ui';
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
      <Card title="Your workspaces">
        {orgs.isPending && <p>Loading…</p>}
        {orgs.error && <p role="alert">{orgs.error.message}</p>}
        {orgs.data?.length === 0 && <p>You do not belong to a workspace yet. Create one, or open an invitation link.</p>}
        <ul className="space-y-2">
          {orgs.data?.map((o) => <li key={o.id}><Link to={`/o/${o.id}`}>{o.name}</Link></li>)}
        </ul>
      </Card>
      <Card title="Create a workspace">
        <ActionForm submit="Create" action={async (d) => {
          const id = must(await supabase.rpc('create_organisation', { p_name: String(d.get('name')) }));
          await client.invalidateQueries();
          navigate(`/o/${id}`);
        }}>
          <Field label="Business name" name="name" maxLength={120} />
        </ActionForm>
      </Card>
    </>
  );
}
