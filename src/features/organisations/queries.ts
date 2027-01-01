import { useQuery } from '@tanstack/react-query';
import { canManageMembers, needsMfa } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';

export const organisationsQuery = (userId: string) => ({
  queryKey: ['organisations', userId],
  queryFn: async () => must(await supabase.from('organisations').select('id,name,timezone,currency').order('name')),
});

/** The workspace, your role in it, its members and open invitations. */
export function useWorkspace(orgId: string, userId: string, hasMfa: boolean) {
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
  const ready = !!org.data && !blocked;

  const members = useQuery({
    queryKey: ['members', orgId, userId],
    enabled: ready,
    queryFn: async () => {
      const rows = must(await supabase.from('memberships').select('user_id,role_key,status').eq('organisation_id', orgId));
      const people = must(await supabase.from('profiles').select('id,full_name').in('id', rows.map((r) => r.user_id)));
      return rows.map((r) => ({ ...r, name: people.find((p) => p.id === r.user_id)?.full_name || 'Unnamed user' }));
    },
  });

  const invitations = useQuery({
    queryKey: ['invitations', orgId, userId],
    enabled: ready && canManageMembers(org.data?.role ?? ''),
    queryFn: async () => must(await supabase.from('invitations').select('id,email,role_key,expires_at')
      .eq('organisation_id', orgId).is('accepted_at', null).is('revoked_at', null)
      .gt('expires_at', new Date().toISOString()).order('expires_at')),
  });

  return { org, members, invitations, blocked };
}
