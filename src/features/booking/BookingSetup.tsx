import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActionForm, Alert, Field, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function BookingSetup({ org, orgId, userId }: WorkspaceData) {
  const client = useQueryClient();
  const [copied, setCopied] = useState(false);
  const page = useQuery({
    queryKey: ['booking-page', orgId, userId],
    queryFn: async () => must(await supabase.from('booking_pages').select('*').eq('organisation_id', orgId).eq('user_id', userId)),
  });
  const mine = page.data?.[0];
  const link = mine ? `${window.location.origin}/b/${mine.token}` : '';
  return (
    <div className="enter mx-auto w-full max-w-[45rem] space-y-6 px-4 py-6 text-white md:px-8">
      <header>
        <h1 className="text-4xl font-extrabold">📅 Your booking link</h1>
        <p className="text-muted-navy">Clients pick a free time, and it lands as a new lead with the meeting already in your calendar.</p>
      </header>
      {page.error && <div className="rounded-2xl bg-surface p-3"><Alert>{page.error.message}</Alert></div>}
      {page.isPending && <Skeleton />}
      {mine?.active && (
        <div className="space-y-3 rounded-[1.75rem] bg-cobalt p-5">
          <p className="break-all font-semibold">{link}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary btn-small" onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy link'}</button>
            <a className="btn btn-small bg-white text-navy" href={link} target="_blank" rel="noreferrer">See the page</a>
          </div>
        </div>
      )}
      {!page.isPending && rankOf(org.data!.role) >= 20 && (
        <section className="panel p-5">
          <ActionForm key={mine?.token ?? 'new'} compact submit={mine ? 'Save' : 'Create my link'} action={async (d) => {
            const get = (k: string) => String(d.get(k) ?? '');
            const days = d.getAll('days').map(Number);
            if (!days.length) throw new Error('Pick at least one day.');
            if (get('closes') <= get('opens')) throw new Error('The finish time has to be after the start.');
            const row = { title: get('title'), intro: get('intro'), days, opens: get('opens'), closes: get('closes'), minutes: Number(get('minutes')), active: d.has('active') };
            must(mine ? await supabase.from('booking_pages').update(row).eq('organisation_id', orgId).eq('user_id', userId).select('token')
              : await supabase.from('booking_pages').insert({ ...row, organisation_id: orgId }).select('token'));
            await client.invalidateQueries({ queryKey: ['booking-page', orgId, userId] });
            return 'Saved.';
          }}>
            <Field label="Heading" name="title" maxLength={80} defaultValue={mine?.title ?? 'Book a chat'} />
            <Field label="A line under it (optional)" name="intro" maxLength={500} required={false} defaultValue={mine?.intro} />
            <fieldset className="flex flex-wrap gap-3"><legend className="mb-1 text-sm font-medium">Days you take meetings</legend>
              {DAYS.map((name, i) => <label key={name} className="flex items-center gap-1.5"><input type="checkbox" name="days" value={i + 1} defaultChecked={(mine?.days ?? [1, 2, 3, 4, 5]).includes(i + 1)} className="size-5 accent-cobalt" />{name}</label>)}
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="From" name="opens" type="time" defaultValue={mine?.opens.slice(0, 5) ?? '09:00'} />
              <Field label="To" name="closes" type="time" defaultValue={mine?.closes.slice(0, 5) ?? '17:00'} />
              <label className="block space-y-1.5"><span className="text-sm font-medium">Each meeting</span>
                <select name="minutes" className="field" defaultValue={mine?.minutes ?? 30}>{[15, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select>
              </label>
            </div>
            <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={mine?.active ?? true} className="size-5 accent-cobalt" />Take bookings</label>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
