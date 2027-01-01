import { useQuery } from '@tanstack/react-query';
import { must, supabase } from '../../lib/supabase';

export const useTemplates = (orgId: string) => useQuery({
  queryKey: ['templates', orgId],
  queryFn: async () => must(await supabase.from('email_templates').select('*').eq('organisation_id', orgId).order('created_at')),
});
