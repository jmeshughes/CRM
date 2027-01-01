import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ActionForm, Alert, Field } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import { date, todayIn } from '../leads/format';
import { addDays } from '../leads/queue';
import { useAction } from '../leads/queries';
import { METRICS, type Metric } from './challenge';

/** A shared target with a prize. Managers set and remove them; everyone sees progress. */
export function Challenges({ orgId, timezone, canManage = false }: { orgId: string; timezone: string; canManage?: boolean }) {
  const client = useQueryClient();
  const action = useAction();
  const today = todayIn(timezone);
  const list = useQuery({ queryKey: ['challenges', orgId], queryFn: async () => must(await supabase.rpc('challenge_progress', { p_org: orgId })) });
  const rows = list.data ?? [];
  if (!rows.length && !canManage && !list.error) return null;

  return (
    <section aria-label="Team challenge" className="space-y-3">
      {(list.error || action.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{action.error ?? list.error!.message}</Alert></div>}
      {rows.map((c) => {
        const won = c.done >= c.goal;
        return (
          <div key={c.id} className={`rounded-[1.75rem] p-6 text-navy ${won ? 'bg-mint' : 'bg-lime'}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-extrabold">{won ? '🎉' : '🏁'} {c.title}</h2>
              <p className="font-extrabold tabular-nums">{c.done} of {c.goal} {METRICS[c.metric as Metric]}</p>
            </div>
            <div className="mt-3 h-5 rounded-full bg-white/60"><div className="h-5 rounded-full bg-cobalt transition-all" style={{ width: `${Math.min(100, (c.done / c.goal) * 100)}%` }} /></div>
            <p className="mt-2 flex flex-wrap justify-between gap-2 font-semibold">
              <span>{c.prize && `Prize: ${c.prize}`}</span>
              <span>{won ? 'Done!' : c.ends < today ? `Ended ${date(c.ends)}` : c.starts > today ? `Starts ${date(c.starts)}` : `Ends ${date(c.ends)}`}
                {canManage && <button type="button" className="ml-3 underline" onClick={() => void action.run(supabase.from('challenges').delete().eq('id', c.id))}>Remove</button>}</span>
            </p>
          </div>
        );
      })}
      {canManage && (
        <details className="rounded-[1.75rem] bg-surface p-5 text-ink">
          <summary className="list-none text-lg font-extrabold">+ Set a team challenge</summary>
          <div className="pt-4">
            <ActionForm submit="Start challenge" action={async (d) => {
              must(await supabase.from('challenges').insert({
                organisation_id: orgId, title: String(d.get('title')), metric: String(d.get('metric')), goal: Number(d.get('goal')),
                prize: String(d.get('prize')), starts: today, ends: String(d.get('ends')),
              }).select('id'));
              await client.invalidateQueries({ queryKey: ['challenges', orgId] });
            }}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" name="title" maxLength={80} placeholder="Big week" />
                <Field label="Prize" name="prize" maxLength={120} required={false} placeholder="Pizza on Friday" />
                <label className="block space-y-1.5"><span className="text-sm font-medium">Count</span>
                  <select name="metric" className="field">{Object.entries(METRICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                </label>
                <Field label="Target" name="goal" type="number" min={1} max={100000} defaultValue={20} />
                <Field label="Last day" name="ends" type="date" min={today} defaultValue={addDays(today, 7)} />
              </div>
            </ActionForm>
          </div>
        </details>
      )}
    </section>
  );
}
