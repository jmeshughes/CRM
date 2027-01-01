import { useQuery } from '@tanstack/react-query';
import { Alert } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import { useAction } from '../leads/queries';

/** Today's head-to-head: most conversations wins. */
export function Duels({ orgId, userId, people, canStart }: { orgId: string; userId: string; people: { user_id: string; name: string }[]; canStart: boolean }) {
  const action = useAction();
  const list = useQuery({ queryKey: ['duels', orgId, userId], queryFn: async () => must(await supabase.rpc('duels_today', { p_org: orgId })) });
  const rivals = people.filter((p) => p.user_id !== userId);

  return (
    <section aria-label="Head to head" className="space-y-3 rounded-[1.75rem] bg-night p-6">
      <h2 className="text-2xl font-extrabold">⚔️ Head to head</h2>
      <p className="text-muted-navy">Today only. Most conversations wins.</p>
      {(list.error || action.error) && <div className="rounded-2xl bg-surface p-3"><Alert>{action.error ?? list.error!.message}</Alert></div>}
      {list.data?.map((d) => (
        <div key={d.id} className="rounded-2xl bg-white p-4 text-navy">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
            <p><b className="block text-4xl tabular-nums">{d.mine}</b>You</p>
            <span className="font-extrabold">v</span>
            <p><b className="block text-4xl tabular-nums">{d.theirs}</b>{d.them_name}</p>
          </div>
          <p className="mt-2 text-center font-semibold">{d.mine === d.theirs ? 'Neck and neck.' : d.mine > d.theirs ? 'You’re ahead!' : `${d.theirs - d.mine} behind. Get calling.`}</p>
          <button type="button" className="mx-auto block text-sm underline" onClick={() => void action.run(supabase.from('duels').delete().eq('id', d.id))}>Call it off</button>
        </div>
      ))}
      {canStart && (rivals.length ? (
        <select aria-label="Challenge a colleague" className="h-11 w-full rounded-full bg-white px-4 font-semibold text-navy" value=""
          onChange={(e) => { if (e.target.value) void action.run(supabase.rpc('start_duel', { p_org: orgId, p_opponent: e.target.value })); }}>
          <option value="">Challenge a colleague…</option>
          {rivals.map((p) => <option key={p.user_id} value={p.user_id}>{p.name}</option>)}
        </select>
      ) : <p className="font-semibold">You need a colleague to race.</p>)}
    </section>
  );
}
