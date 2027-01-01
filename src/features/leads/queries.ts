import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { must, supabase } from '../../lib/supabase';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

export const personName = (c: { first_name: string; last_name: string } | null) =>
  c ? `${c.first_name} ${c.last_name}`.trim() : 'Unknown contact';

export function useStages(orgId: string) {
  return useQuery({
    queryKey: ['stages', orgId],
    queryFn: async () => must(await supabase.from('pipeline_stages').select('*').eq('organisation_id', orgId).order('position')),
  });
}

/** Leads you are allowed to see, newest first. Limited to 1,000 until paging is added. */
export function useLeads({ orgId, userId }: WorkspaceData) {
  const stages = useStages(orgId);
  const leads = useQuery({
    queryKey: ['leads', orgId, userId],
    queryFn: async () => must(await supabase.from('opportunities')
      .select('*, contacts(first_name,last_name,email,phone), companies(name)')
      .eq('organisation_id', orgId).is('archived_at', null).order('reference', { ascending: false }).limit(1000)),
  });
  const rows = (leads.data ?? []).map((l) => {
    const stage = stages.data?.find((s) => s.id === l.stage_id);
    return {
      ...l,
      name: personName(l.contacts),
      company: l.companies?.name ?? '',
      stageName: stage?.name ?? '',
      kind: (stage?.kind ?? 'open') as 'open' | 'won' | 'lost',
      probability: stage?.probability ?? 0,
    };
  });
  return { rows, stages: stages.data ?? [], isPending: leads.isPending || stages.isPending, error: leads.error ?? stages.error };
}

/** Runs a write, shows any error and refreshes the screen. */
export function useAction() {
  const client = useQueryClient();
  const [error, setError] = useState<string>();
  async function run(call: PromiseLike<{ error: { message: string } | null }>) {
    setError(undefined);
    const result = await call;
    if (result.error) setError(result.error.message);
    await client.invalidateQueries();
    return !result.error;
  }
  return { run, error };
}
