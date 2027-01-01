import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ActionForm, Alert, Field, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import { useAction } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { exact } from './lines';

export function Products({ org, orgId }: WorkspaceData) {
  const { role, currency } = org.data!;
  const client = useQueryClient();
  const action = useAction();
  const manage = rankOf(role) >= 30;
  const products = useQuery({ queryKey: ['products', orgId], queryFn: async () => must(await supabase.from('products').select('*').eq('organisation_id', orgId).order('name')) });
  return (
    <div className="enter mx-auto w-full max-w-[60rem] space-y-6 px-4 py-6 text-white md:px-8">
      <header>
        <h1 className="text-4xl font-extrabold">🏷️ Price list</h1>
        <p className="text-muted-navy">What you sell. Add any of it to a quote with one tap.</p>
      </header>
      {(products.error || action.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{action.error ?? products.error!.message}</Alert></div>}
      {products.isPending && <Skeleton />}
      {products.data?.length === 0 && <p>Nothing on the list yet.{!manage && ' A manager can add to it.'}</p>}
      <ul className="grid gap-3 sm:grid-cols-3">
        {products.data?.map((p) => (
          <li key={p.id} className="panel space-y-1 p-5">
            <b className="block">{p.name}</b>
            <p className="text-2xl font-extrabold tabular-nums">{exact(p.price, currency)}</p>
            {manage && <button type="button" className="link text-muted" onClick={() => { if (confirm(`Remove "${p.name}" from the list?`)) void action.run(supabase.from('products').delete().eq('id', p.id)); }}>Remove</button>}
          </li>
        ))}
      </ul>
      {manage && (
        <section className="panel p-5">
          <ActionForm compact submit="Add to list" action={async (d) => {
            must(await supabase.from('products').insert({ organisation_id: orgId, name: String(d.get('name')), price: Number(d.get('price')) }).select('id'));
            await client.invalidateQueries({ queryKey: ['products', orgId] });
          }}>
            <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
              <Field label="Product or service" name="name" maxLength={120} />
              <Field label={`Price (${currency})`} name="price" type="number" min={0} step="0.01" />
            </div>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
