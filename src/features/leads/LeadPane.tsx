import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useRef, useState } from 'react';
import { ActionForm, Alert } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { celebrate } from '../fun/celebrate';
import { logContact, type Contact } from '../deck/log';
import { ContactDialog, type Draft } from '../deck/LogDialog';
import { HEAT, heatOf, quietDays } from '../deck/rules';
import { Trail } from '../playbooks/Trail';
import { LeadQuotes } from '../quotes/LeadQuotes';
import { QUOTES } from '../../config/features';
import { WhyLost } from '../graveyard/WhyLost';
import { UseTemplate } from '../templates/UseTemplate';
import { Duplicates, EditContact } from './ContactTools';
import { Documents } from '../documents/Documents';
import { LeadForms } from '../forms/LeadForms';
import { TaskList } from '../tasks/TaskList';
import { date, money, todayIn } from './format';
import { History } from './History';
import { addDays } from './queue';
import { useAction, type useLeads } from './queries';

export type Lead = ReturnType<typeof useLeads>['rows'][number];
type Stage = ReturnType<typeof useLeads>['stages'][number];
const TYPES = { note: 'Note', call: 'Call', email: 'Email', meeting: 'Meeting', system: 'Update' } as const;

/** Everything about one lead, with the actions you need most at the top. */
export function LeadPane({ data, lead, leads, stages, onBack }: { data: WorkspaceData; lead: Lead; leads: Lead[]; stages: Stage[]; onBack: () => void }) {
  const { org, members, orgId, userId } = data;
  const { role, currency, timezone } = org.data!;
  const canAssign = rankOf(role) >= 30;
  const canEdit = canAssign || (rankOf(role) >= 20 && lead.owner_id === userId);
  const action = useAction();
  const client = useQueryClient();
  const note = useRef<HTMLInputElement>(null);
  const type = useRef<HTMLSelectElement>(null);
  const follow = useRef<HTMLDetailsElement>(null);
  const today = todayIn(timezone);
  const activities = useQuery({
    queryKey: ['activities', lead.id],
    queryFn: async () => must(await supabase.from('activities').select('*').eq('opportunity_id', lead.id)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(200)),
  });
  const save = (patch: { stage_id?: string; owner_id?: string | null; value?: number; next_follow_up?: string | null; next_follow_up_time?: string | null; priority?: string; follow_up_method?: string | null }) =>
    void action.run(supabase.from('opportunities').update(patch).eq('id', lead.id)).then((ok) => {
      if (ok && patch.stage_id !== lead.stage_id && stages.find((s) => s.id === patch.stage_id)?.kind === 'won') celebrate(money(lead.value, currency));
    });
  const setFollowUp = (value: string | null) => { if (follow.current) follow.current.open = false; save({ next_follow_up: value }); };
  const addNote = () => {
    if (type.current) type.current.value = 'note';
    note.current?.focus();
  };
  const [asking, setAsking] = useState<{ channel: 'call' | 'email' | 'meeting'; draft: Draft; error?: string }>();
  const ask = (channel: 'call' | 'email' | 'meeting') => canEdit && setAsking({ channel, draft: { note: '', next: channel, followUp: '', time: '' } });
  async function saveContact(c: Contact) {
    const { error } = await logContact(lead.id, today, c);
    if (error) { setAsking({ channel: c.channel, draft: c, error: `${error.message}. Your notes are still here.` }); return; }
    setAsking(undefined);
    if (c.result === 'won') celebrate(money(lead.value, currency));
    await client.invalidateQueries();
  }
  const dayIn = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso));
  const quiet = quietDays({ lastContact: lead.last_contact_at ? dayIn(lead.last_contact_at) : null, created: dayIn(lead.created_at) }, today);
  const heat = HEAT[heatOf(quiet)];
  const open = stages.filter((s) => s.kind === 'open');
  const index = open.findIndex((s) => s.id === lead.stage_id);
  const who = (id: string | null) => members.data?.find((m) => m.user_id === id)?.name ?? 'System';
  const cell = 'bg-surface p-4';
  const inline = 'w-full bg-transparent font-medium disabled:cursor-default';

  return (
    <article className="enter mx-auto w-full max-w-[53.75rem] space-y-7 px-5 py-8 md:px-12 md:py-10">
      <button type="button" onClick={onBack} className="btn btn-secondary btn-small lg:hidden"><ArrowLeft size={16} />Back</button>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {lead.kind === 'open' && <span className="chip mb-2 inline-block" style={{ background: heat.colour }}>{!lead.last_contact_at && quiet === 0 ? 'New today, no contact yet' : `${heat.label}, ${quiet} ${quiet === 1 ? 'day' : 'days'} ${lead.last_contact_at ? 'since contact' : 'and no contact yet'}`}</span>}
          <h2 className="text-4xl leading-tight font-extrabold">{lead.name}</h2>
          <p className="text-base text-muted">{lead.company || `Lead #${lead.reference}`}</p>
        </div>
        <p className="text-4xl font-medium tracking-tight tabular-nums">{money(lead.value, currency)}</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {lead.contacts?.phone && <a className="btn btn-primary" href={`tel:${lead.contacts.phone}`} onClick={() => ask('call')}>Call</a>}
        {lead.contacts?.email && <a className="btn btn-secondary" href={`mailto:${lead.contacts.email}`} onClick={() => ask('email')}>Email</a>}
        {canEdit && lead.contacts?.email && <UseTemplate orgId={orgId} leadId={lead.id} stageId={lead.stage_id} contacted={!!lead.last_contact_at} email={lead.contacts.email} onSent={() => ask('email')}
          values={{ first_name: lead.contacts.first_name, company: lead.company, my_name: members.data?.find((m) => m.user_id === userId)?.name ?? '' }} />}
        {canEdit && <EditContact lead={lead} />}
        {canEdit && <>
          {lead.follow_up_method === 'meeting' && <button type="button" className="btn btn-secondary" onClick={() => ask('meeting')}>Log meeting</button>}
          <button type="button" className="btn btn-secondary" onClick={addNote}>Add note</button>
          <details ref={follow} className="relative">
            <summary className="btn btn-secondary list-none">Set follow-up</summary>
            <div className="panel absolute left-0 z-10 mt-2 w-60 space-y-1 p-2 shadow-xl">
              {([['Today', 0], ['Tomorrow', 1], ['In a week', 7]] as const).map(([label, days]) => (
                <button key={label} type="button" className="block w-full rounded-lg px-3 py-2 text-left hover:bg-canvas" onClick={() => setFollowUp(addDays(today, days))}>{label}</button>
              ))}
              <input type="date" aria-label="Follow-up date" className="field" value={lead.next_follow_up ?? ''} onChange={(e) => setFollowUp(e.target.value || null)} />
              {lead.next_follow_up && <input key={lead.next_follow_up_time} type="time" aria-label="Follow-up time" className="field" defaultValue={lead.next_follow_up_time?.slice(0, 5) ?? ''} onBlur={(e) => { if (e.target.value !== (lead.next_follow_up_time?.slice(0, 5) ?? '')) save({ next_follow_up_time: e.target.value || null }); }} />}
              {lead.next_follow_up && <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-muted hover:bg-canvas" onClick={() => setFollowUp(null)}>Clear date</button>}
            </div>
          </details>
        </>}
      </div>
      {action.error && <Alert>{action.error}</Alert>}
      <Duplicates lead={lead} leads={leads} orgId={orgId} canEdit={canEdit} />
      {lead.kind === 'lost' && !lead.lost_reason && canEdit && <WhyLost leadId={lead.id} name={lead.name} />}
      {lead.lost_reason && <p className="font-semibold">🪦 {lead.lost_reason}</p>}

      <div>
        <div className="flex gap-1">
          {open.map((s, i) => (
            <button key={s.id} type="button" disabled={!canEdit} aria-label={`Move to ${s.name}`} title={`${s.emoji} ${s.name}`.trim()} onClick={() => save({ stage_id: s.id })}
              className="flex-1 py-2 disabled:cursor-default">
              <span className={`block h-2.5 rounded-full transition-colors ${lead.kind === 'won' || (lead.kind === 'open' && i <= index) ? 'bg-cobalt' : 'bg-line'}`} />
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">{stages.find((s) => s.id === lead.stage_id)?.emoji} {lead.stageName}</span>
          {canEdit && (
            <span className="flex gap-2">
              {stages.filter((s) => s.kind !== 'open').map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === lead.stage_id} className={`btn btn-small ${s.id === lead.stage_id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => save({ stage_id: s.id })}>{s.name}</button>
              ))}
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
        <div className={cell}><span className="block text-muted">Phone</span><span className="break-all">{lead.contacts?.phone ?? '–'}</span></div>
        <div className={cell}><span className="block text-muted">Email</span><span className="break-all">{lead.contacts?.email ?? '–'}</span></div>
        <label className={cell}><span className="block text-muted">Owner</span>
          <select className={inline} disabled={!canAssign} value={lead.owner_id ?? ''} onChange={(e) => save({ owner_id: e.target.value || null })}>
            <option value="">Unassigned</option>
            {members.data?.filter((m) => m.user_id === lead.owner_id || (m.status === 'active' && m.role_key !== 'read_only')).map((m) => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
          </select>
        </label>
        <div className={cell}><span className="block text-muted">Next follow-up</span>{lead.next_follow_up ? date(lead.next_follow_up) : '–'}{lead.next_follow_up_time && ` at ${lead.next_follow_up_time.slice(0, 5)}`}</div>
        <label className={cell}><span className="block text-muted">Priority</span>
          <select className={inline} disabled={!canEdit} value={lead.priority} onChange={(e) => save({ priority: e.target.value })}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
        </label>
        <div className={cell}><span className="block text-muted">Source</span>{lead.source || '–'}</div>
        <label className={cell}><span className="block text-muted">Value ({currency})</span>
          <input key={lead.value} type="number" min={0} step="0.01" disabled={!canEdit} defaultValue={lead.value} className={inline}
            onBlur={(e) => { const v = Number(e.target.value || 0); if (v !== lead.value) save({ value: v }); }} />
        </label>
        <label className={cell}><span className="block text-muted">Follow up by</span>
          <select className={inline} disabled={!canEdit} value={lead.follow_up_method ?? ''} onChange={(e) => save({ follow_up_method: e.target.value || null })}>
            <option value="">Not set</option><option value="call">Call</option><option value="email">Email</option><option value="meeting">Meeting</option>
          </select>
        </label>
        <div className={cell}><span className="block text-muted">Reference</span>#{lead.reference}</div>
      </div>

      {lead.kind === 'open' && <Trail key={`playbook-${lead.id}`} orgId={orgId} leadId={lead.id} canEdit={canEdit} />}

      {QUOTES && <LeadQuotes key={`quotes-${lead.id}`} orgId={orgId} leadId={lead.id} currency={currency} email={lead.contacts?.email ?? null} firstName={lead.contacts?.first_name || lead.name} canEdit={canEdit} />}

      <Documents key={`docs-${lead.id}`} orgId={orgId} leadId={lead.id} canEdit={canEdit} />

      <LeadForms key={`forms-${lead.id}`} orgId={orgId} leadId={lead.id} email={lead.contacts?.email ?? null} firstName={lead.contacts?.first_name || lead.name} canEdit={canEdit} />

      <TaskList key={lead.id} data={data} leadId={lead.id} canAdd={canEdit} />

      <section className="space-y-4">
        <h3 className="text-lg font-semibold">History</h3>
        {canEdit && (
          <ActionForm key={lead.id} compact submit="Save to history" action={async (d) => {
            const kind = String(d.get('type'));
            const outcome = kind === 'note' ? null : kind === 'email' ? 'sent' : 'spoke';
            must(await supabase.from('activities').insert({ organisation_id: orgId, opportunity_id: lead.id, type: kind, body: String(d.get('body')), outcome }).select('id'));
            await client.invalidateQueries();
          }}>
            <div className="flex gap-2">
              <select ref={type} name="type" aria-label="Type" className="field w-32! shrink-0">{(['note', 'call', 'email', 'meeting'] as const).map((t) => <option key={t} value={t}>{TYPES[t]}</option>)}</select>
              <input ref={note} name="body" required maxLength={4000} aria-label="What happened?" placeholder="What happened?" className="field" />
            </div>
          </ActionForm>
        )}
        {activities.error && <Alert>{activities.error.message}</Alert>}
        {activities.data && <History entries={activities.data} who={who} timezone={timezone} />}
      </section>
      {asking && <ContactDialog key={asking.error ?? 'new'} name={lead.name} channel={asking.channel} today={today} closed={lead.kind !== 'open'}
        initial={asking.draft} error={asking.error} onSave={(c) => void saveContact(c)} onCancel={() => setAsking(undefined)} />}
    </article>
  );
}
