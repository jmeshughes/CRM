import { useQueryClient } from '@tanstack/react-query';
import { Download, Plus, Upload } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { ActionForm, Alert, Field, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { duplicatesOf } from './duplicates';
import { csvCell, money, todayIn } from './format';
import { ImportLeads } from './ImportLeads';
import { inOrder, LeadList, type ListLead } from './LeadList';
import { LeadPane } from './LeadPane';
import { useLeads } from './queries';
import { SplitView } from './SplitView';

export function Leads(data: WorkspaceData) {
  const { org, members, orgId, userId } = data;
  const { rows, stages, isPending, error } = useLeads(data);
  const client = useQueryClient();
  const navigate = useNavigate();
  const { leadId } = useParams();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [typed, setTyped] = useState({ name: '', company: '', email: '', phone: '' });
  const adding = params.has('new');
  const importing = params.has('import');
  const { role, currency, timezone } = org.data!;
  const canEdit = rankOf(role) >= 20;
  const canAssign = rankOf(role) >= 30;
  const today = todayIn(timezone);
  const ownerName = (id: string | null) => members.data?.find((m) => m.user_id === id)?.name ?? 'Unassigned';
  const q = search.trim().toLowerCase();
  const dayIn = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso));
  const dated: ListLead[] = rows.map((l) => ({ ...l, lastContact: l.last_contact_at ? dayIn(l.last_contact_at) : null, created: dayIn(l.created_at) }));
  const shown = dated.filter((l) => !q || [l.name, l.company, l.contacts?.email, l.contacts?.phone, `#${l.reference}`].join(' ').toLowerCase().includes(q));
  function exportCsv() {
    const lines = [['Reference', 'Name', 'Company', 'Email', 'Phone', 'Stage', 'Owner', 'Value', 'Next follow-up'],
      ...shown.map((l) => [l.reference, l.name, l.company, l.contacts?.email, l.contacts?.phone, l.stageName, ownerName(l.owner_id), l.value, l.next_follow_up])];
    const url = URL.createObjectURL(new Blob([lines.map((r) => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `leads-${today}.csv` }).click();
    URL.revokeObjectURL(url);
  }

  const seen = adding ? duplicatesOf(typed, rows).slice(0, 3) : [];
  const selected = rows.find((l) => l.id === leadId) ?? (leadId ? undefined : inOrder(shown, today)[0]);

  return (
    <SplitView showDetail={!!leadId || ((adding || importing) && canEdit)}
      list={<>
        <header className="sticky top-0 z-10 space-y-3 bg-surface px-6 pt-8 pb-3">
          <div className="flex items-center justify-between">
            <h1 className="text-[1.75rem] font-semibold tracking-tight">Leads</h1>
            <div className="flex gap-2">
              {rankOf(role) >= 40 && <button type="button" className="icon-btn" aria-label="Export CSV" title="Export CSV" onClick={exportCsv} disabled={!shown.length}><Download size={18} /></button>}
              {canEdit && <button type="button" className="icon-btn" aria-label="Import CSV" title="Import CSV" onClick={() => setParams({ import: '' })} disabled={isPending}><Upload size={18} /></button>}
              {canEdit && <button type="button" className="btn btn-primary btn-small" onClick={() => setParams({ new: '' })}><Plus size={16} />Add lead</button>}
            </div>
          </div>
          <input aria-label="Filter leads" type="search" placeholder="Filter by name, company, email…" className="field" value={search} onChange={(e) => setSearch(e.target.value)} />
        </header>
        {error && <div className="px-6"><Alert>{error.message}</Alert></div>}
        {isPending && <Skeleton />}
        {!isPending && !shown.length && <p className="px-6 py-4 text-muted">{rows.length ? 'No leads match.' : 'No leads yet. Add your first one.'}</p>}
        <LeadList leads={shown} today={today} currency={currency} searching={!!q} selectedId={adding || importing ? undefined : selected?.id}
          ownerOf={(l) => (l.owner_id === userId ? null : ownerName(l.owner_id))} onSelect={(id) => navigate(`/o/${orgId}/leads/${id}`)} />
      </>}
      detail={importing && canEdit && !isPending ? (
          <ImportLeads orgId={orgId} userId={userId} onClose={() => setParams({})}
            existing={rows.map((l) => ({ name: l.name, company: l.company ?? '', email: l.contacts?.email ?? '' }))} />
      ) : adding && canEdit ? (
          <div className="enter mx-auto max-w-2xl px-5 py-8 md:px-12">
            <h2 className="mb-5 text-3xl font-semibold tracking-tight">New lead</h2>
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
              <div className="grid gap-4 sm:grid-cols-2" onChange={(e) => {
                const d = new FormData((e.target as HTMLInputElement).form!);
                const get = (k: string) => String(d.get(k) ?? '');
                setTyped({ name: `${get('first')} ${get('last')}`, company: get('company'), email: get('email'), phone: get('phone') });
              }}>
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
              {seen.length > 0 && (
                <div role="status" className="rounded-2xl bg-amber p-4 text-navy">
                  <p className="font-extrabold">👀 Seen this one before?</p>
                  {seen.map((l) => <button key={l.id} type="button" className="link block" onClick={() => navigate(`/o/${orgId}/leads/${l.id}`)}>#{l.reference} {l.name}{l.company && `, ${l.company}`}. Open it instead</button>)}
                </div>
              )}
            </ActionForm>
          </div>

      ) : selected
        ? <LeadPane key={selected.id} data={data} lead={selected} leads={rows} stages={stages} onBack={() => navigate(`/o/${orgId}/leads`)} />
        : !isPending && <p className="p-12 text-muted">{leadId ? 'This lead is not available.' : 'Select a lead to see it here.'}</p>} />
  );
}
