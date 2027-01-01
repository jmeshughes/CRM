import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import { date } from '../leads/format';
import { useAction } from '../leads/queries';
import { exact, totals, type Line } from './lines';

const STATUS = { draft: ['Draft', 'bg-canvas text-ink'], sent: ['Sent', 'bg-amber text-navy'], accepted: ['Accepted 🎉', 'bg-mint text-navy'], declined: ['Declined', 'bg-coral text-navy'] } as const;
const blank: Line = { name: '', qty: 1, price: 0 };

function Builder({ orgId, leadId, currency, onDone }: { orgId: string; leadId: string; currency: string; onDone: () => void }) {
  const products = useQuery({ queryKey: ['products', orgId], queryFn: async () => must(await supabase.from('products').select('*').eq('organisation_id', orgId).order('name')) });
  const action = useAction();
  const [title, setTitle] = useState('Quote');
  const [lines, setLines] = useState<Line[]>([blank]);
  const [vat, setVat] = useState(0);
  const [note, setNote] = useState('');
  const [expires, setExpires] = useState('');
  const set = (i: number, patch: Partial<Line>) => setLines(lines.map((l, n) => (n === i ? { ...l, ...patch } : l)));
  const sum = totals(lines, vat);
  return (
    <form className="panel space-y-3 p-4" onSubmit={(e) => {
      e.preventDefault();
      void action.run(supabase.from('quotes').insert({ organisation_id: orgId, opportunity_id: leadId, title, items: lines, vat_rate: vat, note, expires: expires || null }))
        .then((ok) => { if (ok) onDone(); });
    }}>
      <input aria-label="Quote title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
      {!!products.data?.length && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Add from price list">
          {products.data.map((p) => <button key={p.id} type="button" className="btn btn-secondary btn-small"
            onClick={() => setLines([...lines.filter((l) => l.name), { name: p.name, qty: 1, price: p.price }])}>+ {p.name}</button>)}
        </div>
      )}
      {lines.map((l, i) => (
        <div key={i} className="flex flex-wrap gap-2">
          <input aria-label={`Line ${i + 1} description`} placeholder="What it is" required maxLength={120} value={l.name} onChange={(e) => set(i, { name: e.target.value })} className="field min-w-40 flex-1" />
          <input aria-label={`Line ${i + 1} quantity`} type="number" min={0.01} max={10000} step="0.01" required value={l.qty} onChange={(e) => set(i, { qty: Number(e.target.value) })} className="field w-20!" />
          <input aria-label={`Line ${i + 1} price each`} type="number" min={0} step="0.01" required value={l.price} onChange={(e) => set(i, { price: Number(e.target.value) })} className="field w-28!" />
          <button type="button" className="icon-btn" aria-label={`Remove line ${i + 1}`} disabled={lines.length < 2} onClick={() => setLines(lines.filter((_, n) => n !== i))}>✕</button>
        </div>
      ))}
      <button type="button" className="link" disabled={lines.length >= 30} onClick={() => setLines([...lines, blank])}>+ Add a line</button>
      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-muted">VAT %<input type="number" min={0} max={100} step="0.5" value={vat} onChange={(e) => setVat(Number(e.target.value))} className="field w-24!" /></label>
        <label className="flex items-center gap-2 text-muted">Valid until<input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="field w-auto!" /></label>
      </div>
      <textarea aria-label="Note to the client" placeholder="A note to the client (optional)" maxLength={1000} rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="field h-auto! py-2.5" />
      <p className="text-right text-2xl font-extrabold tabular-nums">{exact(sum.total, currency)}{vat > 0 && <span className="block text-sm font-normal text-muted">includes {exact(sum.vat, currency)} VAT</span>}</p>
      {action.error && <Alert>{action.error}</Alert>}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary btn-small">Save quote</button>
        <button type="button" className="btn btn-secondary btn-small" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

/** Quotes for one lead: build, send the link, and watch for the answer. */
export function LeadQuotes({ orgId, leadId, currency, email, firstName, canEdit }: {
  orgId: string; leadId: string; currency: string; email: string | null; firstName: string; canEdit: boolean;
}) {
  const client = useQueryClient();
  const action = useAction();
  const [building, setBuilding] = useState(false);
  const [copied, setCopied] = useState('');
  const quotes = useQuery({
    queryKey: ['quotes', leadId],
    refetchInterval: 60_000,
    queryFn: async () => must(await supabase.from('quotes').select('*').eq('opportunity_id', leadId).order('number', { ascending: false })),
  });
  const link = (token: string) => `${window.location.origin}/q/${token}`;
  /** a quote goes live the first time its link is shared */
  const send = (id: string, status: string) => { if (status === 'draft') void action.run(supabase.from('quotes').update({ status: 'sent' }).eq('id', id)); };
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">Quotes</h3>
      {(action.error || quotes.error) && <Alert>{action.error ?? quotes.error!.message}</Alert>}
      <ul className="space-y-2">
        {quotes.data?.map((q) => {
          const [label, colour] = STATUS[q.status as keyof typeof STATUS];
          return (
            <li key={q.id} className="space-y-2 rounded-2xl border border-line p-4">
              <div className="flex flex-wrap items-center gap-2">
                <b className="flex-1">Q{q.number} {q.title}</b>
                <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${colour}`}>{label}</span>
                <b className="tabular-nums">{exact(q.total, currency)}</b>
              </div>
              <p className="text-sm text-muted">
                {q.responded_at ? `${q.responded_by} answered on ${date(q.responded_at)}` : q.opened_at ? `👀 Opened on ${date(q.opened_at)}` : q.status === 'sent' ? 'Not opened yet' : 'Only your team can see this so far'}
              </p>
              <div className="flex flex-wrap gap-2">
                {canEdit && !q.responded_at && <button type="button" className="btn btn-secondary btn-small" onClick={() => {
                  send(q.id, q.status);
                  void navigator.clipboard.writeText(link(q.token)).then(() => setCopied(q.id), () => setCopied(''));
                }}>{copied === q.id ? 'Link copied' : 'Copy client link'}</button>}
                {canEdit && !q.responded_at && email && <a className="btn btn-primary btn-small" onClick={() => send(q.id, q.status)}
                  href={`mailto:${email}?subject=${encodeURIComponent(`Your quote: ${q.title}`)}&body=${encodeURIComponent(`Hi ${firstName},\r\n\r\nHere is your quote. You can read it and accept it here:\r\n${link(q.token)}\r\n`)}`}>Email it</a>}
                {q.status !== 'draft' && <a className="btn btn-secondary btn-small" href={link(q.token)} target="_blank" rel="noreferrer">See what they see</a>}
                {canEdit && !q.responded_at && <button type="button" className="btn btn-secondary btn-small" onClick={() => { if (confirm(`Delete quote Q${q.number}?`)) void action.run(supabase.from('quotes').delete().eq('id', q.id)); }}>Delete</button>}
              </div>
            </li>
          );
        })}
      </ul>
      {canEdit && (building
        ? <Builder orgId={orgId} leadId={leadId} currency={currency} onDone={() => { setBuilding(false); void client.invalidateQueries({ queryKey: ['quotes', leadId] }); }} />
        : <button type="button" className="btn btn-secondary btn-small" onClick={() => setBuilding(true)}>+ New quote</button>)}
    </section>
  );
}
