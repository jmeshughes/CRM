import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { Alert } from '../../app/ui';
import { supabase } from '../../lib/supabase';
import type { FormField } from './fields';

type Published = { business: string; name: string; intro: string; fields: FormField[]; privacy_url: string | null; personal: boolean };

const Sheet = ({ children }: { children: ReactNode }) => (
  <main className="min-h-dvh px-3 py-8"><div className="sheet mx-auto max-w-[560px] space-y-5 p-6 md:p-9">{children}</div></main>
);
const Label = ({ text, optional, children }: { text: string; optional?: boolean; children: ReactNode }) => (
  <label className="block space-y-1.5"><span className="font-semibold">{text}{optional && <span className="font-normal text-muted"> (optional)</span>}</span>{children}</label>
);

/** What a client sees. No account needed; it can only read the form and send answers. */
export function PublicForm() {
  const { token = '' } = useParams();
  const form = useQuery({
    queryKey: ['public-form', token],
    retry: 1,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const result = await supabase.rpc('get_form', { p_token: token });
      if (result.error) throw new Error(result.error.message);
      return result.data as unknown as Published | null;
    },
  });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  if (form.isPending) return <Sheet><p>Loading…</p></Sheet>;
  if (form.error) return <Sheet><h1 className="text-3xl font-extrabold">We could not load this form.</h1><p>Check your connection and refresh the page.</p></Sheet>;
  if (sent) return <Sheet><h1 className="text-4xl font-extrabold">Thank you.</h1><p>Your answers have gone to {form.data!.business}.</p></Sheet>;
  if (!form.data) return <Sheet><h1 className="text-3xl font-extrabold">This form is not available.</h1><p>Ask whoever sent it for a new link.</p></Sheet>;
  const { business, name, intro, fields, privacy_url, personal } = form.data;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const answers = Object.fromEntries([...data.entries()].filter(([k]) => k !== 'consent' && k !== 'website'));
    setBusy(true);
    setError('');
    const result = await supabase.rpc('submit_form', { p_token: token, p_answers: answers as Record<string, string>, p_consent: data.has('consent'), p_trap: String(data.get('website') ?? '') });
    setBusy(false);
    if (result.error) setError(result.error.message);
    else setSent(true);
  }

  return (
    <Sheet>
      <header>
        <p className="font-semibold text-muted">{business}</p>
        <h1 className="text-4xl leading-tight font-extrabold">{name}</h1>
        {intro && <p className="mt-2 whitespace-pre-wrap">{intro}</p>}
      </header>
      <form onSubmit={submit} className="space-y-4">
        {!personal && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label text="First name"><input name="first_name" required maxLength={80} autoComplete="given-name" className="field" /></Label>
            <Label text="Last name" optional><input name="last_name" maxLength={80} autoComplete="family-name" className="field" /></Label>
          </div>
          <Label text="Email"><input name="email" type="email" maxLength={254} autoComplete="email" className="field" /></Label>
          <Label text="Phone"><input name="phone" type="tel" maxLength={40} autoComplete="tel" className="field" /></Label>
          <p className="text-sm text-muted">Give us an email address, a phone number or both.</p>
          <Label text="Company" optional><input name="company" maxLength={160} autoComplete="organization" className="field" /></Label>
        </>}
        {fields.map((f) => (
          <Label key={f.id} text={f.label} optional={!f.required}>
            {f.type === 'long' ? <textarea name={f.id} required={f.required} maxLength={2000} rows={4} className="field h-auto! py-2.5" />
              : f.type === 'choice' ? (
                <select name={f.id} required={f.required} className="field" defaultValue="">
                  <option value="">Choose…</option>{f.options?.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : <input name={f.id} required={f.required} maxLength={200} type={f.type === 'phone' ? 'tel' : f.type} className="field" />}
          </Label>
        ))}
        {/* hidden from people; bots tend to fill it in */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
        <label className="flex items-start gap-3">
          <input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0 accent-cobalt" />
          <span>I agree to {business} using these details to contact me.</span>
        </label>
        {privacy_url && <p className="text-sm"><a className="underline" href={privacy_url} target="_blank" rel="noreferrer noopener">Privacy notice</a></p>}
        {error && <Alert>{error}</Alert>}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Sending…' : 'Send'}</button>
      </form>
    </Sheet>
  );
}
