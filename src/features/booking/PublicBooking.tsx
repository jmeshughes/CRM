import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { Alert, Field } from '../../app/ui';
import { supabase } from '../../lib/supabase';
import { byDay, dayName, type Slot } from './slots';

type Published = { business: string; host: string; title: string; intro: string; minutes: number; slots: Slot[] };

const Sheet = ({ children }: { children: ReactNode }) => (
  <main className="min-h-dvh px-3 py-8"><div className="sheet mx-auto max-w-[35rem] space-y-5 p-6 md:p-9">{children}</div></main>
);

export function PublicBooking() {
  const { token = '' } = useParams();
  const page = useQuery({
    queryKey: ['public-booking', token], retry: 1, refetchOnWindowFocus: false,
    queryFn: async () => {
      const result = await supabase.rpc('get_booking', { p_token: token });
      if (result.error) throw new Error(result.error.message);
      return result.data as unknown as Published | null;
    },
  });
  const [day, setDay] = useState('');
  const [slot, setSlot] = useState<Slot>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  if (page.isPending) return <Sheet><p>Loading…</p></Sheet>;
  if (page.error) return <Sheet><h1 className="text-3xl font-extrabold">We could not load this page.</h1><p>Check your connection and refresh the page.</p></Sheet>;
  const p = page.data;
  if (!p) return <Sheet><h1 className="text-3xl font-extrabold">This booking page is not available.</h1><p>Ask whoever sent it for a new link.</p></Sheet>;
  if (done) return <Sheet><h1 className="text-4xl font-extrabold">You’re booked in. 🎉</h1><p>{dayName(slot!.day)} at {slot!.at} with {p.host}. They have your details and will be in touch to confirm where.</p></Sheet>;
  const days = byDay(p.slots);
  const shownDay = day || days[0]?.[0] || '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const d = new FormData(event.currentTarget);
    const get = (k: string) => String(d.get(k) ?? '');
    setBusy(true);
    setError('');
    const result = await supabase.rpc('book_slot', { p_token: token, p_day: slot!.day, p_at: slot!.at, p_first: get('first'), p_last: get('last'), p_email: get('email'), p_phone: get('phone'), p_note: get('note'), p_consent: d.has('consent'), p_trap: get('website') });
    setBusy(false);
    if (result.error) { setError(result.error.message); await page.refetch(); } else setDone(true);
  }

  return (
    <Sheet>
      <header>
        <p className="font-semibold text-muted">{p.host}, {p.business}</p>
        <h1 className="text-4xl leading-tight font-extrabold">{p.title}</h1>
        <p className="text-muted">{p.minutes} minutes</p>
        {p.intro && <p className="mt-2 whitespace-pre-wrap">{p.intro}</p>}
      </header>
      {!days.length ? <p className="font-semibold">No free times in the next two weeks. Please get in touch another way.</p> : <>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Pick a day">
          {days.map(([d]) => <button key={d} type="button" aria-pressed={d === shownDay} className={`btn btn-small shrink-0 ${d === shownDay ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setDay(d); setSlot(undefined); }}>{dayName(d)}</button>)}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="group" aria-label="Pick a time">
          {days.find(([d]) => d === shownDay)?.[1].map((at) => {
            const on = slot?.day === shownDay && slot.at === at;
            return <button key={at} type="button" aria-pressed={on} className={`btn btn-small ${on ? 'bg-cobalt text-white' : 'btn-secondary'}`} onClick={() => setSlot({ day: shownDay, at })}>{at}</button>;
          })}
        </div>
      </>}
      {slot && (
        <form onSubmit={submit} className="enter space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" name="first" maxLength={80} autoComplete="given-name" />
            <Field label="Last name" name="last" maxLength={80} required={false} autoComplete="family-name" />
          </div>
          <Field label="Email" name="email" type="email" maxLength={254} autoComplete="email" />
          <Field label="Phone (optional)" name="phone" type="tel" maxLength={40} required={false} autoComplete="tel" />
          <Field label="What would you like to talk about? (optional)" name="note" maxLength={1000} required={false} />
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
          <label className="flex items-start gap-3"><input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0 accent-cobalt" /><span>I agree to {p.business} using these details to contact me.</span></label>
          {error && <Alert>{error}</Alert>}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Booking…' : `Book ${dayName(slot.day)} at ${slot.at}`}</button>
        </form>
      )}
    </Sheet>
  );
}
