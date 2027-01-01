import { useQuery } from '@tanstack/react-query';
import { must, supabase } from '../../lib/supabase';

export const usePlaybooks = (orgId: string) => useQuery({
  queryKey: ['playbooks', orgId],
  queryFn: async () => must(await supabase.from('playbooks').select('*').eq('organisation_id', orgId).order('created_at')),
});
