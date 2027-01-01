import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from '../../app/ui';
import { supabase } from '../../lib/supabase';
import { decodeCsv, parseCsv, planImport, type Known, type Plan } from './importCsv';

/** Adds the rows one at a time through the same checked function as "Add lead". */
export function ImportLeads({ orgId, userId, existing, onClose }: { orgId: string; userId: string; existing: Known[]; onClose: () => void }) {
  const client = useQueryClient();
  const [plan, setPlan] = useState<Plan>();
  const [error, setError] = useState('');
  const [done, setDone] = useState(0);
  const [state, setState] = useState<'choosing' | 'working' | 'finished'>('choosing');

  async function choose(file: File | undefined) {
    setError(''); setPlan(undefined); setState('choosing'); setDone(0);
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error('That file is over 1 MB.');
      if (!/\.(csv|txt)$/i.test(file.name)) throw new Error('Choose a CSV file. In Excel: File, Save As, then "CSV UTF-8".');
      setPlan(planImport(parseCsv(decodeCsv(await file.arrayBuffer())), existing));
    } catch (e) { setError((e as Error).message); }
  }

  async function run() {
    setState('working');
    let added = 0;
    for (const r of plan!.ready) {
      const { error } = await supabase.rpc('create_lead', {
        p_org: orgId, p_first: r.first, p_last: r.last, p_email: r.email, p_phone: r.phone,
        p_company: r.company, p_value: r.value, p_source: r.source, p_owner: userId,
      });
      // stop at the first failure; choosing the file again skips what is already in
      if (error) { setError(`Stopped after ${added}: ${error.message}. Choose the file again to add the rest.`); break; }
      setDone(++added);
    }
    await client.invalidateQueries();
    setState('finished');
  }

  const ready = plan?.ready.length ?? 0;
  return (
    <div className="enter mx-auto max-w-2xl space-y-5 px-5 py-8 md:px-12">
      <h2 className="text-3xl font-semibold tracking-tight">Import leads</h2>
      <p className="text-muted">Choose a CSV file with a heading row: First name, Last name, Company, Email, Phone, Value, Source. Only a name is required. Imported leads are yours, in the first pipeline stage.</p>
      <p><a className="link underline" href="/filead-sample-leads.csv" download>Download a sample file</a></p>
      <input type="file" accept=".csv,text/csv" aria-label="CSV file" className="field py-2" disabled={state === 'working'} onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ''; }} />
      {error && <Alert>{error}</Alert>}
      {plan && state === 'choosing' && <>
        <p className="font-semibold">{ready} to import{plan.skipped.length ? `, ${plan.skipped.length} skipped` : ''}.</p>
        {ready > 0 && (
          <ul className="divide-y divide-line">
            {plan.ready.slice(0, 5).map((r, i) => <li key={i} className="py-2">{[r.first, r.last].join(' ')}<span className="text-muted">{[r.company, r.email].filter(Boolean).map((x) => `, ${x}`)}</span></li>)}
          </ul>
        )}
        {plan.skipped.length > 0 && <ul className="text-sm text-muted">{plan.skipped.slice(0, 10).map((s) => <li key={s.line}>Row {s.line}: {s.reason}</li>)}</ul>}
        {plan.ignored.length > 0 && <p className="text-sm text-muted">Columns not imported: {plan.ignored.join(', ')}.</p>}
      </>}
      <p role="status" className="font-semibold">{state === 'working' ? `Importing ${done} of ${ready}…` : state === 'finished' ? `${done} ${done === 1 ? 'lead' : 'leads'} imported.` : ''}</p>
      <div className="flex gap-2">
        {state === 'choosing' && ready > 0 && <button type="button" className="btn btn-primary" onClick={() => void run()}>Import {ready} {ready === 1 ? 'lead' : 'leads'}</button>}
        {state !== 'working' && <button type="button" className="btn btn-secondary" onClick={onClose}>{state === 'finished' ? 'Done' : 'Cancel'}</button>}
      </div>
    </div>
  );
}
