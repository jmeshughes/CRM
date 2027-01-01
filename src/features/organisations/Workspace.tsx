import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ActionForm, Card, Field } from '../../app/ui';
import { assignableRoles, canManageMembers, needsMfa, rankOf, ROLES } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import { MfaEnrol } from '../auth/Mfa';

export function Workspace({ userId, hasMfa, onMfa }: { userId: string; hasMfa: boolean; onMfa: () => void }) {
  const { orgId = '' } = useParams();
  const client = useQueryClient();
  const [error, setError] = useState<string>();

  const org = useQuery({
    queryKey: ['org', orgId, userId],
    queryFn: async () => {
      const organisation = must(await supabase.from('organisations').select('*').eq('id', orgId).single());
      const mine = must(await supabase.from('memberships').select('role_key')
        .eq('organisation_id', orgId).eq('user_id', userId).single());
      return { ...organisation, role: mine.role_key };
    },
  });
  const blocked = !!org.data && needsMfa(org.data.role, org.data.require_mfa) && !hasMfa;

  const members = useQuery({
    queryKey: ['members', orgId, userId],
    enabled: !!org.data && !blocked,
    queryFn: async () => {
      const rows = must(await supabase.from('memberships').select('user_id,role_key,status').eq('organisation_id', orgId));
      const people = must(await supabase.from('profiles').select('id,full_name').in('id', rows.map((r) => r.user_id)));
      return rows.map((r) => ({ ...r, name: people.find((p) => p.id === r.user_id)?.full_name || 'Unnamed user' }));
    },
  });

  if (org.isPending) return <p>Loading…</p>;
  if (org.error) return <p role="alert">This workspace is not available. <Link to="/">Back</Link></p>;
  if (blocked) return <MfaEnrol onDone={onMfa} />;

  const { role, name } = org.data;

  async function update(user: string, newRole: string, status: string) {
    setError(undefined);
    const result = await supabase.rpc('update_member', { p_org: orgId, p_user: user, p_role: newRole, p_status: status });
    if (result.error) setError(result.error.message);
    await client.invalidateQueries();
  }

  return (
    <>
      <p><Link to="/">All workspaces</Link></p>
      <Card title={name}>
        <h2 className="font-semibold">Team</h2>
        {error && <p role="alert" className="text-red-700 dark:text-red-400">{error}</p>}
        {members.error && <p role="alert">{members.error.message}</p>}
        <ul className="divide-y divide-stone-200 dark:divide-stone-800">
          {members.data?.map((m) => {
            const editable = canManageMembers(role) && rankOf(m.role_key) <= rankOf(role);
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-2 py-2">
                <span className="flex-1">{m.name}{m.status !== 'active' && ' (deactivated)'}</span>
                {editable ? (
                  <>
                    <select aria-label={`Role for ${m.name}`} className="w-auto!" value={m.role_key}
                      onChange={(e) => void update(m.user_id, e.target.value, m.status)}>
                      {assignableRoles(role).map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
                    </select>
                    <button type="button" onClick={() => {
                      const next = m.status === 'active' ? 'deactivated' : 'active';
                      if (next === 'active' || confirm(`Remove ${m.name}'s access?`)) void update(m.user_id, m.role_key, next);
                    }}>{m.status === 'active' ? 'Deactivate' : 'Reactivate'}</button>
                  </>
                ) : <span>{ROLES.find((r) => r.key === m.role_key)?.name}</span>}
              </li>
            );
          })}
        </ul>
      </Card>
      {canManageMembers(role) && (
        <Card title="Invite a colleague">
          <ActionForm submit="Create invitation link" action={async (d) => {
            const token = must(await supabase.rpc('create_invitation', {
              p_org: orgId, p_email: String(d.get('email')), p_role: String(d.get('role')),
            }));
            return `Send this link to them (valid for 7 days, shown once): ${location.origin}/invite#${token}`;
          }}>
            <Field label="Their email" name="email" type="email" />
            <label className="block space-y-1"><span>Role</span>
              <select name="role" defaultValue="sales_employee">
                {assignableRoles(role).map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
              </select>
            </label>
          </ActionForm>
        </Card>
      )}
    </>
  );
}
