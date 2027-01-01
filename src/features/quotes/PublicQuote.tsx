import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { Alert } from '../../app/ui';
import { supabase } from '../../lib/supabase';
import { Confetti } from '../deck/Confetti';
import { date } from '../leads/format';
import { exact, readLines } from './lines';

type Published = { business: string; currency: string; number: number; title: string; items: unknown; vat_rate: number; subtotal: number; total: number;
  note: string; expires: string | null; status: 'sent' | 'accepted' | 'declined'; expired: boolean; for: string };

const Sheet = ({ children }: { children: ReactNode }) => (
  <main className="min-h-dvh px-3 py-8"><div className="sheet mx-auto max-w-[40rem] space-y-5 p-6 md:p-9">{children}</div></main>
);

/** What the client sees. No account needed. */
export function PublicQuote() {
  const { token = '' } = useParams();
  const quote = useQuery({
    queryKey: ['public-quote', token], retry: 1, refetchOnWindowFocus: false,
    queryFn: async () => {
      const result = await supabase.rpc('get_quote', { p_token: token });
      if (result.error) throw new Error(result.error.message);
      return result.data as unknown as Published | null;
    },
  });
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (quote.isPending) return <Sheet><p>Loading…</p></Sheet>;
  if (quote.error) return <Sheet><h1 className="text-3xl font-extrabold">We could not load this quote.</h1><p>Check your connection and refresh the page.</p></Sheet>;
  const q = quote.data;
  if (!q) return <Sheet><h1 className="text-3xl font-extrabold">This quote is not available.</h1><p>Ask whoever sent it for a new link.</p></Sheet>;

  async function answer(accept: boolean) {
    if (!name.trim()) { setError('Please type your name first.'); return; }
    setBusy(true);
    setError('');
    const result = await supabase.rpc('respond_quote', { p_token: token, p_accept: accept, p_name: name, p_total: q!.total });
    if (result.error) setError(result.error.message);
    await quote.refetch();
    setBusy(false);
  }

  return (
    <Sheet>
      <header>
        <p className="font-semibold text-muted">{q.business}</p>
        <h1 className="text-4xl leading-tight font-extrabold">{q.title}</h1>
        <p className="text-muted">Quote Q{q.number} for {q.for}{q.expires && `. Valid until ${date(q.expires)}`}</p>
      </header>
      <ul className="divide-y divide-line border-y border-line">
        {readLines(q.items).map((l, i) => (
          <li key={i} className="flex justify-between gap-3 py-3">
            <span>{l.name}{l.qty !== 1 && <span className="text-muted"> × {l.qty}</span>}</span>
            <span className="tabular-nums">{exact(l.qty * l.price, q.currency)}</span>
          </li>
        ))}
      </ul>
      <div className="text-right">
        {q.vat_rate > 0 && <p className="text-muted">Before VAT {exact(q.subtotal, q.currency)}, VAT at {q.vat_rate}% {exact(q.total - q.subtotal, q.currency)}</p>}
        <p className="text-5xl font-extrabold tabular-nums">{exact(q.total, q.currency)}</p>
      </div>
      {q.note && <p className="whitespace-pre-wrap rounded-2xl bg-canvas p-4">{q.note}</p>}
      {q.status === 'accepted' ? <><Confetti /><p role="status" className="rounded-2xl bg-mint p-4 text-xl font-extrabold text-navy">Accepted. Thank you! {q.business} will be in touch.</p></>
        : q.status === 'declined' ? <p role="status" className="rounded-2xl bg-canvas p-4 font-semibold">You declined this quote. {q.business} has been told.</p>
        : q.expired ? <p className="font-semibold">This quote has expired. Ask {q.business} for a new one.</p>
        : <div className="space-y-3">
            <label className="block space-y-1.5"><span className="font-semibold">Your name</span><input value={name} maxLength={120} autoComplete="name" onChange={(e) => setName(e.target.value)} className="field" /></label>
            {error && <Alert>{error}</Alert>}
            <button type="button" disabled={busy} className="btn btn-primary w-full" onClick={() => void answer(true)}>Accept quote</button>
            <button type="button" disabled={busy} className="btn btn-secondary w-full" onClick={() => void answer(false)}>No thanks</button>
          </div>}
    </Sheet>
  );
}
