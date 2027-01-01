import { useQueryClient } from '@tanstack/react-query';
import { Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ActionForm, Alert, Field, PageHeader, Panel, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { csvCell, date, money, todayIn } from './format';
import { useAction, useLeads } from './queries';

export function Leads(data: WorkspaceData) {
  const { org, members, orgId, userId } = data;
  const { rows, stages, isPending, error } = useLeads(data);
  const action = useAction();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const view = params.get('view') === 'board' ? 'board' : 'table';
  const adding = params.has('new');
  const { role, currency, timezone } = org.data!;
  const canEdit = rankOf(role) >= 20;
  const canAssign = rankOf(role) >= 30;
  const today = todayIn(timezone);
  const ownerName = (id: string | null) => members.data?.find((m) => m.user_id === id)?.name ?? 'Unassigned';
  const q = search.trim().toLowerCase();
  const shown = rows.filter((l) => !q || [l.name, l.company, l.contacts?.email, l.contacts?.phone, `#${l.reference}`].join(' ').toLowerCase().includes(q));
  const move = (id: string, stage_id: string) => void action.run(supabase.from('opportunities').update({ stage_id }).eq('id', id));

  function exportCsv() {
    const lines = [['Reference', 'Name', 'Company', 'Email', 'Phone', 'Stage', 'Owner', 'Value', 'Next follow-up'],
      ...shown.map((l) => [l.reference, l.name, l.company, l.contacts?.email, l.contacts?.phone, l.stageName, ownerName(l.owner_id), l.value, l.next_follow_up])];
    const url = URL.createObjectURL(new Blob([lines.map((r) => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `leads-${today}.csv` }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader title="Leads" subtitle="Every enquiry, who owns it and what happens next."
        action={canEdit && <button type="button" className="btn btn-primary" onClick={() => setParams(adding ? {} : { new: '' })}><Plus size={18} />Add lead</button>} />

      {adding && canEdit && (
        <Panel title="New lead">
          <div className="max-w-xl px-6 pb-6">
            <ActionForm submit="Save lead" action={async (d) => {
              const get = (k: string) => String(d.get(k) ?? '');
              const owner = canAssign ? get('owner') : userId;
              const id = must(await supabase.rpc('create_lead', {
                p_org: orgId, p_first: get('first'), p_last: get('last'), p_email: get('email'), p_phone: get('phone'),
                p_company: get('company'), p_value: Number(get('value') || 0), p_source: get('source'),
                // null means unassigned
                p_owner: (owner || null) as string,
              }));
              await client.invalidateQueries();
              navigate(`/o/${orgId}/leads/${id}`);
            }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="First name" name="first" maxLength={80} />
                <Field label="Last name" name="last" maxLength={80} required={false} />
                <Field label="Email" name="email" type="email" required={false} />
                <Field label="Phone" name="phone" type="tel" maxLength={40} required={false} />
                <Field label="Company" name="company" maxLength={160} required={false} />
                <Field label="Source" name="source" maxLength={80} required={false} placeholder="Website, referral…" />
                <Field label={`Estimated value (${currency})`} name="value" type="number" min={0} step="0.01" required={false} />
                {canAssign && (
                  <label className="block space-y-1.5"><span className="text-sm font-medium">Owner</span>
                    <select name="owner" className="field" defaultValue={userId}>
                      <option value="">Unassigned</option>
                      {members.data?.filter((m) => m.status === 'active' && m.role_key !== 'read_only').map((m) => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
                    </select>
                  </label>
                )}
              </div>
            </ActionForm>
          </div>
        </Panel>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-xl border border-line bg-surface p-1">
          {(['table', 'board'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setParams(v === 'board' ? { view: 'board' } : {})}
              className={`h-9 rounded-lg px-4 text-sm font-medium ${view === v ? 'bg-active' : 'text-muted'}`}>{v === 'table' ? 'Table' : 'Board'}</button>
          ))}
        </div>
        <input aria-label="Search leads" type="search" placeholder="Search name, company, email…" className="field max-w-sm flex-1" value={search} onChange={(e) => setSearch(e.target.value)} />
        {rankOf(role) >= 40 && <button type="button" className="btn btn-secondary ml-auto" onClick={exportCsv} disabled={!shown.length}><Download size={18} />Export CSV</button>}
      </div>

      {action.error && <Alert>{action.error}</Alert>}
      {error && <Alert>{error.message}</Alert>}
      {isPending && <Skeleton />}
      {!isPending && !shown.length && <div className="panel p-10 text-center text-muted">{rows.length ? 'No leads match your search.' : 'No leads yet. Add your first one.'}</div>}

      {view === 'table' && shown.length > 0 && (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-line text-sm text-muted">
              <tr>{['Lead', 'Stage', 'Owner', 'Value', 'Next follow-up'].map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((l) => (
                <tr key={l.id} className="hover:bg-active/50">
                  <td className="px-5 py-3"><Link to={`/o/${orgId}/leads/${l.id}`} className="link">{l.name}</Link><span className="block text-sm text-muted">{l.company || `#${l.reference}`}</span></td>
                  <td className="px-5 py-3">{l.stageName}</td>
                  <td className="px-5 py-3">{ownerName(l.owner_id)}</td>
                  <td className="px-5 py-3 tabular-nums">{money(l.value, currency)}</td>
                  <td className={`px-5 py-3 ${l.kind === 'open' && l.next_follow_up && l.next_follow_up < today ? 'font-medium text-danger' : ''}`}>
                    {l.next_follow_up ? `${date(l.next_follow_up)}${l.kind === 'open' && l.next_follow_up < today ? ' (overdue)' : ''}` : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === 'board' && !isPending && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((s) => {
            const cards = shown.filter((l) => l.stage_id === s.id);
            return (
              <section key={s.id} aria-label={s.name} className="w-72 shrink-0 rounded-xl border border-line p-3"
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id) move(id, s.id); }}>
                <h2 className="flex justify-between px-1 font-semibold">{s.name}<span className="text-muted">{cards.length}</span></h2>
                <p className="px-1 pb-3 text-sm text-muted">{money(cards.reduce((t, l) => t + l.value, 0), currency)}</p>
                <div className="space-y-2">
                  {cards.map((l) => (
                    <article key={l.id} draggable={canEdit} onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)} className="panel space-y-2 p-3">
                      <Link to={`/o/${orgId}/leads/${l.id}`} className="link block">{l.name}</Link>
                      <p className="text-sm text-muted">{[l.company, ownerName(l.owner_id)].filter(Boolean).join(', ')}</p>
                      <p className="text-sm tabular-nums">{money(l.value, currency)}</p>
                      {canEdit && (
                        <select aria-label={`Move ${l.name} to stage`} className="field h-9! text-sm" value={l.stage_id} onChange={(e) => move(l.id, e.target.value)}>
                          {stages.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </select>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
