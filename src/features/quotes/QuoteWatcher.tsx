import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { must, supabase } from '../../lib/supabase';
import { celebrate } from '../fun/celebrate';
import { exact } from './lines';

const SEEN = 'filead-seen-quotes';
const seen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN) ?? '[]') as string[]; } catch { return []; } };

/** Sounds the gong when a client accepts one of your quotes, once per quote on each device. */
export function QuoteWatcher({ orgId, userId, currency }: { orgId: string; userId: string; currency: string }) {
  const accepted = useQuery({
    queryKey: ['accepted-quotes', orgId, userId],
    refetchInterval: 60_000,
    queryFn: async () => must(await supabase.from('quotes').select('id, total').eq('organisation_id', orgId).eq('created_by', userId)
      .eq('status', 'accepted').gte('responded_at', new Date(Date.now() - 7 * 864e5).toISOString()).order('responded_at').limit(20)),
  });
  useEffect(() => {
    const done = seen();
    const news = accepted.data?.find((q) => !done.includes(q.id));
    if (!news) return;
    celebrate(exact(news.total, currency), 'Quote accepted!');
    try { localStorage.setItem(SEEN, JSON.stringify([...done, news.id].slice(-100))); } catch { /* private window */ }
  }, [accepted.data, currency]);
  return null;
}
