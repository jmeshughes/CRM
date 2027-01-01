import { useState } from 'react';
import { Alert } from '../../app/ui';
import { supabase } from '../../lib/supabase';
import { useAction } from '../leads/queries';
import { REASONS } from './reasons';

/** Asked once, when a deal is lost. The answers build the graveyard chart. */
export function WhyLost({ leadId, name, onDone }: { leadId: string; name: string; onDone?: () => void }) {
  const action = useAction();
  const [other, setOther] = useState('');
  const save = (reason: string) => void action.run(supabase.from('opportunities').update({ lost_reason: reason }).eq('id', leadId)).then((ok) => { if (ok) onDone?.(); });
  return (
    <div className="space-y-3 rounded-2xl bg-night p-4 text-white">
      <p className="text-lg font-extrabold">🪦 Why did {name} go?</p>
      <div className="flex flex-wrap gap-2">
        {REASONS.map((r) => <button key={r} type="button" className="btn btn-small bg-white text-navy" onClick={() => save(r)}>{r}</button>)}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (other.trim()) save(other.trim()); }}>
        <input aria-label="Another reason" placeholder="Something else…" maxLength={120} value={other} onChange={(e) => setOther(e.target.value)} className="field text-ink" />
        <button type="submit" className="btn btn-primary btn-small self-center">Save</button>
      </form>
      {action.error && <Alert>{action.error}</Alert>}
    </div>
  );
}
