import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActionForm, Alert, Field, Page, PageHeader, Panel, Skeleton } from '../../app/ui';
import { assignableRoles, canManageMembers, rankOf, ROLES } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import type { WorkspaceData } from './WorkspaceRoute';

const roleName = (key: string) => ROLES.find((r) => r.key === key)?.name ?? key;

export function Team({ org, members, invitations, orgId, userId }: WorkspaceData) {
  const client = useQueryClient();
  const [error, setError] = useState<string>();
  const role = org.data!.role;

  useEffect(() => {
    if (window.location.hash === '#invite') document.getElementById('invite')?.scrollIntoView();
  }, []);

  async function run(call: PromiseLike<{ error: { message: string } | null }>) {
    setError(undefined);
    const result = await call;
    if (result.error) setError(result.error.message);
    await client.invalidateQueries();
  }
  const update = (user: string, newRole: string, status: string) =>
    run(supabase.rpc('update_member', { p_org: orgId, p_user: user, p_role: newRole, p_status: status }));

  return (
    <Page>
      <PageHeader title="Members" subtitle="Who can access this workspace, and what they can do." />
      {error && <Alert>{error}</Alert>}
      <Panel title="Members">
        {members.isPending && <Skeleton />}
        {members.error && <div className="px-6 pb-6"><Alert>{members.error.message}</Alert></div>}
        <ul className="divide-y divide-line border-t border-line">
          {members.data?.map((m) => (
            <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-6 py-4">
              <span className="min-w-40 flex-1 font-medium">
                {m.name}{m.user_id === userId && <span className="font-normal text-muted"> (you)</span>}
                {m.status !== 'active' && <span className="block text-sm font-normal text-muted">Deactivated</span>}
              </span>
              {canManageMembers(role) && rankOf(m.role_key) <= rankOf(role) ? (
                <>
                  <select aria-label={`Role for ${m.name}`} className="field h-9! w-auto! text-sm" value={m.role_key}
                    onChange={(e) => void update(m.user_id, e.target.value, m.status)}>
                    {assignableRoles(role).map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
                  </select>
                  {m.user_id !== userId && (
                    <button type="button" className="btn btn-secondary btn-small" onClick={() => {
                      const next = m.status === 'active' ? 'deactivated' : 'active';
                      if (next === 'active' || confirm(`Remove ${m.name}'s access?`)) void update(m.user_id, m.role_key, next);
                    }}>{m.status === 'active' ? 'Deactivate' : 'Reactivate'}</button>
                  )}
                </>
              ) : <span className="text-muted">{roleName(m.role_key)}</span>}
            </li>
          ))}
        </ul>
      </Panel>
      {canManageMembers(role) && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Panel id="invite" title="Invite a colleague" hint="You get a link to send them. It lasts 7 days.">
            <div className="px-6 pb-6">
              <ActionForm submit="Create invitation link" action={async (d) => {
                const token = must(await supabase.rpc('create_invitation', {
                  p_org: orgId, p_email: String(d.get('email')), p_role: String(d.get('role')),
                }));
                await client.invalidateQueries();
                return `${location.origin}/invite#${token}`;
              }}>
                <Field label="Their email" name="email" type="email" />
                <label className="block space-y-1.5"><span className="text-sm font-medium">Role</span>
                  <select name="role" className="field" defaultValue="sales_employee">
                    {assignableRoles(role).map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
                  </select>
                </label>
              </ActionForm>
            </div>
          </Panel>
          <Panel title="Open invitations">
            {invitations.error && <div className="px-6 pb-6"><Alert>{invitations.error.message}</Alert></div>}
            {invitations.data?.length === 0 && <p className="px-6 pb-6 text-muted">No invitations are waiting.</p>}
            <ul className="divide-y divide-line border-t border-line">
              {invitations.data?.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 px-6 py-4">
                  <span className="min-w-0 flex-1 font-medium break-all">{i.email}<span className="block text-sm font-normal text-muted">{roleName(i.role_key)}</span></span>
                  <button type="button" className="btn btn-secondary btn-small"
                    onClick={() => void run(supabase.rpc('revoke_invitation', { p_id: i.id }))}>Revoke</button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </Page>
  );
}
