import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import { money } from '../leads/format';

/** Your own monthly figure, filled by the deals you have won this month. */
export function MoneyTarget({ orgId, userId, won, currency }: { orgId: string; userId: string; won: number; currency: string }) {
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [failed, setFailed] = useState('');
  const target = useQuery({
    queryKey: ['target', orgId, userId],
    queryFn: async () => must(await supabase.from('targets').select('amount').eq('organisation_id', orgId).eq('user_id', userId)),
  });
  const amount = target.data?.[0]?.amount;

  async function save(value: number) {
    const { error } = await supabase.from('targets').upsert({ organisation_id: orgId, user_id: userId, amount: value }, { onConflict: 'organisation_id,user_id' });
    if (error) return setFailed(error.message);
    setFailed(''); setEditing(false);
    await client.invalidateQueries({ queryKey: ['target', orgId, userId] });
  }

  return (
    <section aria-label="Your monthly target" className="rounded-[1.75rem] bg-mint p-6 text-navy">
      <p className="text-4xl leading-tight font-extrabold break-words tabular-nums md:text-5xl">{money(won, currency)}</p>
      <p>{amount ? `you’ve won this month, of ${money(amount, currency)}` : 'you’ve won this month'}</p>
      {!!amount && <>
        <div className="mt-3 h-4 rounded-full bg-white/60"><div className="h-4 rounded-full bg-cobalt transition-all" style={{ width: `${Math.min(100, (won / amount) * 100)}%` }} /></div>
        <p className="mt-1 font-extrabold">{won >= amount ? '🎯 Target smashed!' : `${money(amount - won, currency)} to go`}</p>
      </>}
      {(failed || target.error) && <Alert>{failed || target.error!.message}</Alert>}
      {editing ? (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void save(Number(new FormData(e.currentTarget).get('amount'))); }}>
          <input name="amount" type="number" min={1} step="1" required autoFocus defaultValue={amount} aria-label="Monthly target" className="h-10 w-full min-w-0 rounded-full bg-white px-4" />
          <button type="submit" className="btn btn-small bg-cobalt text-white">Save</button>
        </form>
      ) : !target.isPending && <button type="button" className="mt-2 font-semibold underline" onClick={() => setEditing(true)}>{amount ? 'Change target' : 'Set a monthly target'}</button>}
    </section>
  );
}
