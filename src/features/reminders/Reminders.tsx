import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { must, supabase } from '../../lib/supabase';
import { todayIn } from '../leads/format';
import { personName } from '../leads/queries';
import { inWords, isDue, minutesUntil } from './due';

const VERB = { call: 'Call', email: 'Email', meeting: 'Meet' } as Record<string, string>;
const canAsk = () => typeof Notification !== 'undefined' && Notification.permission === 'default';

/** "You're up in 10 minutes", with the last note beside it. Works while Filead is open. */
export function Reminders({ orgId, userId, timezone }: { orgId: string; userId: string; timezone: string }) {
  const [now, setNow] = useState(() => new Date());
  const [closed, setClosed] = useState<string[]>([]);
  const [ask, setAsk] = useState(canAsk);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 20_000); return () => clearInterval(t); }, []);
  const today = todayIn(timezone);
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  const timed = useQuery({
    queryKey: ['reminders', orgId, userId, today],
    refetchInterval: 120_000,
    queryFn: async () => must(await supabase.from('opportunities').select('id, next_follow_up_time, follow_up_method, contacts(first_name,last_name)')
      .eq('organisation_id', orgId).eq('owner_id', userId).eq('next_follow_up', today)
      .not('next_follow_up_time', 'is', null).is('closed_at', null).is('archived_at', null).limit(100)),
  });
  const next = (timed.data ?? [])
    .map((l) => ({ ...l, mins: minutesUntil(l.next_follow_up_time ?? '00:00', clock), key: `${l.id} ${today} ${l.next_follow_up_time}` }))
    .filter((l) => l.next_follow_up_time && isDue(l.mins) && !closed.includes(l.key))
    .sort((a, b) => a.mins - b.mins)[0];
  const note = useQuery({
    queryKey: ['reminder-note', next?.id],
    enabled: !!next,
    queryFn: async () => must(await supabase.from('activities').select('body').eq('opportunity_id', next!.id).neq('type', 'system').order('created_at', { ascending: false }).limit(1)),
  });
  const title = next ? `${VERB[next.follow_up_method ?? 'call'] ?? 'Call'} ${personName(next.contacts)} ${inWords(next.mins)}` : '';
  const key = next?.key;
  useEffect(() => {
    // one desktop alert each, and only if the person has allowed them
    if (key && typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { tag: key });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!next) return null;
  return (
    <div role="alert" className="enter fixed right-3 bottom-3 z-40 w-[min(22rem,calc(100vw-1.5rem))] space-y-2 rounded-3xl bg-lime p-4 text-navy shadow-2xl">
      <p className="text-lg font-extrabold">⏰ {title}</p>
      {note.data?.[0] && <p className="line-clamp-3 text-sm">Last time: {note.data[0].body}</p>}
      <div className="flex flex-wrap gap-2">
        <Link className="btn btn-small bg-navy text-white" to={`/o/${orgId}/leads/${next.id}`} onClick={() => setClosed([...closed, next.key])}>Open lead</Link>
        <button type="button" className="btn btn-small bg-white text-navy" onClick={() => setClosed([...closed, next.key])}>Got it</button>
        {ask && <button type="button" className="text-sm underline" onClick={() => void Notification.requestPermission().then(() => setAsk(false))}>Also alert me outside this tab</button>}
      </div>
    </div>
  );
}
