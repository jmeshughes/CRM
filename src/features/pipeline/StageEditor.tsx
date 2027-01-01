import { useState } from 'react';
import { Alert } from '../../app/ui';
import { supabase } from '../../lib/supabase';
import { useAction, type useStages } from '../leads/queries';
import { COLOURS, colourVar } from './colours';

type Stage = NonNullable<ReturnType<typeof useStages>['data']>[number];

function Row({ stage, orgId, onSave }: { stage?: Stage; orgId: string; onSave: (call: PromiseLike<{ error: { message: string } | null }>) => Promise<boolean> }) {
  const blank = { name: '', emoji: '', colour: '', probability: 50 };
  const [v, setV] = useState(stage ?? blank);
  const changed = !stage || v.name !== stage.name || v.emoji !== stage.emoji || v.colour !== stage.colour || v.probability !== stage.probability;
  const name = stage?.name ?? 'new stage';
  return (
    <form className="flex flex-1 flex-wrap items-center gap-2" onSubmit={(e) => {
      e.preventDefault();
      void onSave(supabase.rpc('save_stage', { p_org: orgId, p_id: (stage?.id ?? null) as string, p_name: v.name, p_probability: v.probability, p_emoji: v.emoji, p_colour: v.colour }))
        .then((ok) => { if (ok && !stage) setV(blank); });
    }}>
      <input aria-label={`Emoji for ${name}`} placeholder="Icon" maxLength={8} value={v.emoji} onChange={(e) => setV({ ...v, emoji: e.target.value })} className="field w-14! text-center" />
      <input aria-label={`Name of ${name}`} placeholder="New stage name" required maxLength={40} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className="field min-w-32 flex-1" />
      {(!stage || stage.kind === 'open') && <label className="flex items-center gap-1 text-sm text-muted"><input type="number" aria-label={`Chance of winning at ${name}`} min={0} max={100} required value={v.probability} onChange={(e) => setV({ ...v, probability: Number(e.target.value) })} className="field w-20!" />% likely</label>}
      <span className="flex gap-1" role="group" aria-label={`Colour for ${name}`}>
        {COLOURS.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={v.colour === c} onClick={() => setV({ ...v, colour: v.colour === c ? '' : c })}
          className={`size-7 rounded-full border-2 ${v.colour === c ? 'border-ink' : 'border-transparent'}`} style={{ background: colourVar(c) }} />)}
      </span>
      {changed && <button type="submit" className="btn btn-primary btn-small">{stage ? 'Save' : 'Add stage'}</button>}
    </form>
  );
}

/** Rename, recolour, reorder, add and remove the steps a deal goes through. */
export function StageEditor({ orgId, stages }: { orgId: string; stages: Stage[] }) {
  const action = useAction();
  const open = stages.filter((s) => s.kind === 'open');
  const shift = (i: number, by: number) => {
    const ids = open.map((s) => s.id);
    [ids[i], ids[i + by]] = [ids[i + by]!, ids[i]!];
    void action.run(supabase.rpc('reorder_stages', { p_org: orgId, p_ids: ids }));
  };
  const remove = (s: Stage, i: number) => {
    const to = open[i - 1] ?? open[i + 1]!;
    if (confirm(`Remove "${s.name}"? Any leads in it move to "${to.name}".`)) void action.run(supabase.rpc('delete_stage', { p_id: s.id, p_move_to: to.id }));
  };
  return (
    <section aria-label="Edit stages" className="panel space-y-3 p-5">
      <h2 className="text-xl font-extrabold">Your stages</h2>
      {action.error && <Alert>{action.error}</Alert>}
      {stages.map((s) => {
        const i = open.indexOf(s);
        return (
          <div key={`${s.id}-${s.name}-${s.emoji}-${s.colour}-${s.probability}`} className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
            <Row stage={s} orgId={orgId} onSave={action.run} />
            {s.kind === 'open' && <span className="flex gap-1">
              <button type="button" className="icon-btn" aria-label={`Move ${s.name} earlier`} disabled={i === 0} onClick={() => shift(i, -1)}>↑</button>
              <button type="button" className="icon-btn" aria-label={`Move ${s.name} later`} disabled={i === open.length - 1} onClick={() => shift(i, 1)}>↓</button>
              <button type="button" className="icon-btn" aria-label={`Remove ${s.name}`} disabled={open.length < 2} onClick={() => remove(s, i)}>✕</button>
            </span>}
          </div>
        );
      })}
      <Row orgId={orgId} onSave={action.run} />
    </section>
  );
}
