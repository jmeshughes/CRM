import { useQuery } from '@tanstack/react-query';
import { must, supabase } from '../../lib/supabase';
import { level } from './levels';

export function Level({ orgId, userId }: { orgId: string; userId: string }) {
  const points = useQuery({ queryKey: ['points', orgId, userId], queryFn: async () => must(await supabase.rpc('my_points', { p_org: orgId })) });
  if (typeof points.data !== 'number') return null;
  const l = level(points.data);
  return (
    <div className="w-full max-w-72">
      <p className="flex justify-between gap-3 font-semibold"><span>Level: <b>{l.name}</b></span><span className="tabular-nums">{l.next ? `${l.toGo} to ${l.next}` : 'Top level'}</span></p>
      <div className="mt-1 h-2.5 rounded-full bg-night"><div className="h-2.5 rounded-full bg-amber" style={{ width: `${l.percent}%` }} /></div>
    </div>
  );
}
