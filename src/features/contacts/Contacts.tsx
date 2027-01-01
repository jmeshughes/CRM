import { useQuery } from '@tanstack/react-query';
import { Alert, Page, PageHeader, Skeleton } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

export function Contacts({ orgId, userId }: WorkspaceData) {
  const contacts = useQuery({
    queryKey: ['contacts', orgId, userId],
    queryFn: async () => must(await supabase.from('contacts').select('*, companies(name)')
      .eq('organisation_id', orgId).order('first_name').limit(1000)),
  });
  return (
    <Page>
      <PageHeader title="Contacts" subtitle="People from your leads." />
      {contacts.isPending && <Skeleton />}
      {contacts.error && <Alert>{contacts.error.message}</Alert>}
      {contacts.data?.length === 0 && <div className="panel p-10 text-center text-muted">Contacts appear here when you add leads.</div>}
      {!!contacts.data?.length && (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left">
            <thead className="border-b border-line text-sm text-muted">
              <tr>{['Name', 'Company', 'Email', 'Phone'].map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {contacts.data.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3 font-medium">{c.first_name} {c.last_name}</td>
                  <td className="px-5 py-3">{c.companies?.name ?? '–'}</td>
                  <td className="px-5 py-3">{c.email ?? '–'}</td>
                  <td className="px-5 py-3">{c.phone ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  );
}
