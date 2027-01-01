import { Mail, Plus, ShieldCheck, UserRound, Users, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar, PageHeader, Panel, Skeleton } from '../../app/ui';
import { canManageMembers, ROLES } from '../../lib/permissions';
import type { WorkspaceData } from './WorkspaceRoute';

function Stat({ label, value, note, icon: Icon }: { label: string; value: string | number; note: string; icon: LucideIcon }) {
  return (
    <div className="panel p-6">
      <div className="flex items-center justify-between text-muted"><span>{label}</span><Icon size={20} /></div>
      <p className="mt-6 text-4xl font-semibold tracking-tight">{value}</p>
      <p className="mt-4 text-sm text-muted">{note}</p>
    </div>
  );
}

export function Overview({ org, members, invitations, orgId, userId }: WorkspaceData) {
  const role = org.data!.role;
  const manager = canManageMembers(role);
  const active = members.data?.filter((m) => m.status === 'active').length;
  const first = members.data?.find((m) => m.user_id === userId)?.name.split(' ')[0];
  return (
    <>
      <PageHeader title="A clearer view of your business." subtitle={`Welcome back${first ? `, ${first}` : ''}. Here is ${org.data!.name} today.`}
        action={manager && <Link to={`/o/${orgId}/team#invite`} className="btn btn-primary"><Plus size={18} />Invite colleague</Link>} />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Team members" value={active ?? '–'} note="With active access" icon={Users} />
        <Stat label="Open invitations" value={manager ? invitations.data?.length ?? '–' : '–'} note={manager ? 'Waiting to be accepted' : 'Visible to administrators'} icon={Mail} />
        <Stat label="Your role" value={ROLES.find((r) => r.key === role)?.name ?? role} note="In this workspace" icon={UserRound} />
        <Stat label="Two-factor" value={org.data!.require_mfa ? 'Everyone' : 'Admins'} note="Who must use it here" icon={ShieldCheck} />
      </div>
      <Panel title="Your team" hint="People with access to this workspace"
        action={<Link to={`/o/${orgId}/team`} className="link text-sm text-muted">View team</Link>}>
        {members.isPending && <Skeleton />}
        <ul className="divide-y divide-line border-t border-line">
          {members.data?.filter((m) => m.status === 'active').slice(0, 5).map((m) => (
            <li key={m.user_id} className="flex items-center gap-4 px-6 py-4">
              <Avatar name={m.name} />
              <span className="flex-1 font-medium">{m.name}</span>
              <span className="text-sm text-muted">{ROLES.find((r) => r.key === m.role_key)?.name}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
