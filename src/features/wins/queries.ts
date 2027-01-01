import { useQuery } from '@tanstack/react-query';
import { must, supabase } from '../../lib/supabase';
import { money } from '../leads/format';

export function useTeamWins(orgId: string) {
  return useQuery({
    queryKey: ['wins', orgId],
    queryFn: async () => must(await supabase.rpc('team_wins', { p_org: orgId })),
  });
}

/** Never names the client: everyone in the team can see this. */
export const describeWin = (w: { who: string; outcome: string; value: number }, currency: string) =>
  `${w.who} ${w.outcome === 'won' ? 'won' : 'moved forward'} a ${money(w.value, currency)} deal`;
