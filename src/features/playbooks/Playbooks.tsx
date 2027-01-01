import { useState } from 'react';
import { Alert, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { supabase } from '../../lib/supabase';
import { useAction } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { usePlaybooks } from './queries';
import { ICON, readSteps, when, type Step } from './steps';

const STARTER: Step[] = [
  { day: 0, method: 'call', what: 'Ring them' },
  { day: 2, method: 'email', what: 'Send the details' },
  { day: 3, method: 'call', what: 'Ring again' },
  { day: 7, method: 'email', what: 'Last friendly nudge' },
];

function Editor({ initial, onSave, onCancel }: { initial?: { emoji: string; name: string; steps: Step[] }; onSave: (v: { emoji: string; name: string; steps: Step[] }) => void; onCancel?: () => void }) {
  const [v, setV] = useState(initial ?? { emoji: '🎯', name: 'New enquiry chaser', steps: STARTER });
  const set = (i: number, patch: Partial<Step>) => setV({ ...v, steps: v.steps.map((s, n) => (n === i ? { ...s, ...patch } : s)) });
  return (
    <form className="panel space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); onSave(v); }}>
      <div className="flex gap-2">
        <input aria-label="Emoji" maxLength={8} value={v.emoji} onChange={(e) => setV({ ...v, emoji: e.target.value })} className="field w-16! text-center" />
        <input aria-label="Playbook name" required maxLength={60} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className="field" />
      </div>
      {v.steps.map((s, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <b className="w-6">{i + 1}.</b>
          <label className="flex items-center gap-1 text-sm text-muted">after<input type="number" aria-label={`Days before step ${i + 1}`} min={0} max={90} required value={s.day} onChange={(e) => set(i, { day: Number(e.target.value) })} className="field w-20!" />days</label>
          <select aria-label={`How, step ${i + 1}`} value={s.method} onChange={(e) => set(i, { method: e.target.value as Step['method'] })} className="field w-auto!">
            <option value="call">Call</option><option value="email">Email</option><option value="meeting">Meeting</option>
          </select>
          <input aria-label={`What to do, step ${i + 1}`} required maxLength={80} value={s.what} onChange={(e) => set(i, { what: e.target.value })} className="field min-w-40 flex-1" />
          <button type="button" className="icon-btn" aria-label={`Remove step ${i + 1}`} disabled={v.steps.length < 2} onClick={() => setV({ ...v, steps: v.steps.filter((_, n) => n !== i) })}>✕</button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-secondary btn-small" disabled={v.steps.length >= 10} onClick={() => setV({ ...v, steps: [...v.steps, { day: 3, method: 'call', what: '' }] })}>+ Add a step</button>
        <button type="submit" className="btn btn-primary btn-small">Save playbook</button>
        {onCancel && <button type="button" className="btn btn-secondary btn-small" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export function Playbooks({ org, orgId, userId }: WorkspaceData) {
  const { role } = org.data!;
  const playbooks = usePlaybooks(orgId);
  const action = useAction();
  const [editing, setEditing] = useState<string>();
  const canAdd = rankOf(role) >= 20;
  const mine = (by: string) => rankOf(role) >= 30 || (canAdd && by === userId);
  return (
    <div className="enter mx-auto w-full max-w-[60rem] space-y-6 px-4 py-6 text-white md:px-8">
      <header>
        <h1 className="text-4xl font-extrabold">🎯 Playbooks</h1>
        <p className="text-muted-navy">A set run of follow-ups. Start one on a lead and the next step lands on your cards by itself. It stops when they reply.</p>
      </header>
      {(playbooks.error || action.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{action.error ?? playbooks.error!.message}</Alert></div>}
      {playbooks.isPending && <Skeleton />}
      {playbooks.data?.map((p) => editing === p.id ? (
        <Editor key={p.id} initial={{ emoji: p.emoji, name: p.name, steps: readSteps(p.steps) }} onCancel={() => setEditing(undefined)}
          onSave={(v) => void action.run(supabase.from('playbooks').update(v).eq('id', p.id)).then((ok) => { if (ok) setEditing(undefined); })} />
      ) : (
        <section key={p.id} className="space-y-3 rounded-[1.75rem] bg-night p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex-1 text-xl font-extrabold">{p.emoji} {p.name}</h2>
            {mine(p.created_by) && <>
              <button type="button" className="btn btn-small bg-white/10 text-white" onClick={() => setEditing(p.id)}>Edit</button>
              <button type="button" className="btn btn-small bg-white/10 text-white" onClick={() => { if (confirm(`Delete "${p.name}"? It stops on any lead running it.`)) void action.run(supabase.from('playbooks').delete().eq('id', p.id)); }}>Delete</button>
            </>}
          </div>
          <ol className="flex flex-wrap gap-2">
            {readSteps(p.steps).map((s, i) => <li key={i} className="min-w-36 flex-1 rounded-2xl bg-white px-3 py-2 text-navy"><b className="block">{ICON[s.method]} {when(s.day, i === 0)}</b><span className="text-sm">{s.what}</span></li>)}
          </ol>
        </section>
      ))}
      {canAdd && !editing && <Editor key={playbooks.data?.length} onSave={(v) => void action.run(supabase.from('playbooks').insert({ ...v, organisation_id: orgId }))} />}
    </div>
  );
}
