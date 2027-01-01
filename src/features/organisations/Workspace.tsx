import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ActionForm, Alert, Field, Mark, Section } from '../../app/ui';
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

  if (org.isPending) return <div className="h-24 animate-pulse rounded-2xl bg-surface" />;
  if (org.error) return <p role="alert">This workspace is not available. <Link className="link" to="/">Back to workspaces</Link></p>;
  if (blocked) return <MfaEnrol onDone={onMfa} />;

  const { role } = org.data;

  async function update(user: string, newRole: string, status: string) {
    setError(undefined);
    const result = await supabase.rpc('update_member', { p_org: orgId, p_user: user, p_role: newRole, p_status: status });
    if (result.error) setError(result.error.message);
    await client.invalidateQueries();
  }

  return (
    <>
      <h1 className="text-[34px] leading-tight font-semibold tracking-tight">Team</h1>
      {error && <Alert>{error}</Alert>}
      <Section title="Members">
        {members.isPending && <div className="m-4 h-8 animate-pulse rounded-lg bg-canvas" />}
        {members.error && <div className="p-4"><Alert>{members.error.message}</Alert></div>}
        <ul className="divide-y divide-line">
          {members.data?.map((m) => {
            const editable = canManageMembers(role) && rankOf(m.role_key) <= rankOf(role);
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Mark small name={m.name} />
                <span className="min-w-40 flex-1 font-medium">
                  {m.name}{m.user_id === userId && <span className="font-normal text-muted"> (you)</span>}
                  {m.status !== 'active' && <span className="block text-sm font-normal text-muted">Deactivated</span>}
                </span>
                {editable ? (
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
                ) : <span className="text-muted">{ROLES.find((r) => r.key === m.role_key)?.name}</span>}
              </li>
            );
          })}
        </ul>
      </Section>
      {canManageMembers(role) && (
        <Section title="Invite a colleague" hint="You get a link to send them. It lasts 7 days.">
          <div className="p-4">
            <ActionForm submit="Create invitation link" action={async (d) => {
              const token = must(await supabase.rpc('create_invitation', {
                p_org: orgId, p_email: String(d.get('email')), p_role: String(d.get('role')),
              }));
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
        </Section>
      )}
    </>
  );
}
