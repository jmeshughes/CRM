import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { Alert } from '../../app/ui';
import { supabase } from '../../lib/supabase';
import type { FormField } from './fields';
import { FormHeading, FormQuestions } from './FormBody';

type Published = { business: string; name: string; intro: string; fields: FormField[]; privacy_url: string | null; personal: boolean };

const Sheet = ({ children }: { children: ReactNode }) => (
  <main className="min-h-dvh px-3 py-8"><div className="sheet mx-auto max-w-[35rem] space-y-5 p-6 md:p-9">{children}</div></main>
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
      <FormHeading business={business} name={name} intro={intro} />
      <form onSubmit={submit} className="space-y-4">
        <FormQuestions business={business} fields={fields} privacy_url={privacy_url} personal={personal} />
        {/* hidden from people; bots tend to fill it in */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
        {error && <Alert>{error}</Alert>}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Sending…' : 'Send'}</button>
      </form>
    </Sheet>
  );
}
