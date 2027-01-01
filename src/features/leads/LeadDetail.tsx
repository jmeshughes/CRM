import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { ActionForm, Alert, Field, PageHeader, Panel, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { TaskList } from '../tasks/TaskList';
import { date, money } from './format';
import { useAction, useLeads } from './queries';

const TYPES = { note: 'Note', call: 'Call', email: 'Email', meeting: 'Meeting', system: 'Update' } as const;

export function LeadDetail(data: WorkspaceData) {
  const { org, members, orgId, userId } = data;
  const { leadId = '' } = useParams();
  const { rows, stages, isPending } = useLeads(data);
  const action = useAction();
  const lead = rows.find((l) => l.id === leadId);
  const activities = useQuery({
    queryKey: ['activities', leadId],
    enabled: !!lead,
    queryFn: async () => must(await supabase.from('activities').select('*').eq('opportunity_id', leadId)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(200)),
  });

  if (isPending) return <Skeleton />;
  if (!lead) return <p role="alert">This lead is not available. <Link className="link" to={`/o/${orgId}/leads`}>Back to leads</Link></p>;

  const { role, currency } = org.data!;
  const canAssign = rankOf(role) >= 30;
  const canEdit = canAssign || (rankOf(role) >= 20 && lead.owner_id === userId);
  const save = (patch: { stage_id?: string; owner_id?: string | null; value?: number; next_follow_up?: string | null; priority?: string }) =>
    void action.run(supabase.from('opportunities').update(patch).eq('id', leadId));
  const who = (id: string | null) => members.data?.find((m) => m.user_id === id)?.name ?? 'System';
  const label = 'block space-y-1.5 text-sm font-medium';

  return (
    <>
      <p><Link className="link text-muted" to={`/o/${orgId}/leads`}>Back to leads</Link></p>
      <PageHeader title={lead.name} subtitle={[`Lead #${lead.reference}`, lead.company, money(lead.value, currency)].filter(Boolean).join(', ')} />
      {action.error && <Alert>{action.error}</Alert>}
      <div className="grid items-start gap-6 xl:grid-cols-[360px_1fr]">
        <div className="space-y-6">
          <Panel title="Details">
            <div className="space-y-4 px-6 pb-6">
              <p className="break-all">
                {lead.contacts?.email ? <a className="link block" href={`mailto:${lead.contacts.email}`}>{lead.contacts.email}</a> : <span className="block text-muted">No email</span>}
                {lead.contacts?.phone ? <a className="link block" href={`tel:${lead.contacts.phone}`}>{lead.contacts.phone}</a> : <span className="block text-muted">No phone</span>}
                {lead.source && <span className="block text-muted">Source: {lead.source}</span>}
              </p>
              <label className={label}>Stage
                <select className="field" disabled={!canEdit} value={lead.stage_id} onChange={(e) => save({ stage_id: e.target.value })}>
                  {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label className={label}>Owner
                <select className="field" disabled={!canAssign} value={lead.owner_id ?? ''} onChange={(e) => save({ owner_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {members.data?.filter((m) => m.user_id === lead.owner_id || (m.status === 'active' && m.role_key !== 'read_only')).map((m) => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
                </select>
              </label>
              <label className={label}>Next follow-up
                <input type="date" className="field" disabled={!canEdit} value={lead.next_follow_up ?? ''} onChange={(e) => save({ next_follow_up: e.target.value || null })} />
              </label>
              <label className={label}>Priority
                <select className="field" disabled={!canEdit} value={lead.priority} onChange={(e) => save({ priority: e.target.value })}>
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                </select>
              </label>
              <label className={label}>Value ({currency})
                <input key={lead.value} type="number" min={0} step="0.01" className="field" disabled={!canEdit} defaultValue={lead.value}
                  onBlur={(e) => { const v = Number(e.target.value || 0); if (v !== lead.value) save({ value: v }); }} />
              </label>
            </div>
          </Panel>
        </div>
        <div className="space-y-6">
          <TaskList data={data} leadId={leadId} canAdd={canEdit} />
          <Panel title="Activity" hint="Calls, emails, meetings and notes">
            {canEdit && (
              <div className="px-6 pb-6">
                <ActionForm submit="Log activity" action={async (d) => {
                  must(await supabase.from('activities').insert({ organisation_id: orgId, opportunity_id: leadId, type: String(d.get('type')), body: String(d.get('body')) }).select('id'));
                  await activities.refetch();
                }}>
                  <label className={label}>Type
                    <select name="type" className="field">{(['note', 'call', 'email', 'meeting'] as const).map((t) => <option key={t} value={t}>{TYPES[t]}</option>)}</select>
                  </label>
                  <Field label="What happened?" name="body" maxLength={4000} />
                </ActionForm>
              </div>
            )}
            {activities.error && <div className="px-6 pb-6"><Alert>{activities.error.message}</Alert></div>}
            <ol className="divide-y divide-line border-t border-line">
              {activities.data?.map((a) => (
                <li key={a.id} className="px-6 py-4">
                  <p className="text-sm text-muted">{TYPES[a.type as keyof typeof TYPES]} by {who(a.actor_id)}, {date(a.created_at)}</p>
                  <p className="whitespace-pre-wrap break-words">{a.body}</p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}
