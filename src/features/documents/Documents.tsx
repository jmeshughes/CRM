import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Skeleton } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';
import { date } from '../leads/format';
import { ACCEPT, checkFile, fileSize, storagePath } from './files';

/** Private files for one lead. Only people who can see the lead can open them. */
export function Documents({ orgId, leadId, canEdit }: { orgId: string; leadId: string; canEdit: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const docs = useQuery({
    queryKey: ['documents', leadId],
    queryFn: async () => {
      // files from leads merged into this one stay where they were, and are listed here
      const merged = must(await supabase.from('opportunities').select('id').eq('merged_into', leadId));
      return must(await supabase.from('documents').select('*').in('opportunity_id', [leadId, ...merged.map((m) => m.id)]).order('created_at', { ascending: false }));
    },
  });
  const bucket = supabase.storage.from('documents');

  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong. Try again.'); }
    await docs.refetch();
    setBusy(false);
  }

  const upload = (file: File) => attempt(async () => {
    const checked = checkFile(file);
    if ('problem' in checked) throw new Error(checked.problem);
    const path = storagePath(orgId, leadId, crypto.randomUUID(), file.name);
    const sent = await bucket.upload(path, file, { contentType: checked.type });
    if (sent.error) throw new Error(sent.error.message);
    const saved = await supabase.from('documents').insert({ organisation_id: orgId, opportunity_id: leadId, name: file.name.slice(0, 200), path, size: file.size });
    if (saved.error) {
      await bucket.remove([path]);
      throw new Error(saved.error.message);
    }
  });

  const download = (path: string, name: string) => attempt(async () => {
    // a short-lived private link, which downloads the file rather than showing it in the page
    const link = await bucket.createSignedUrl(path, 60, { download: name });
    if (link.error) throw new Error(link.error.message);
    window.location.assign(link.data.signedUrl);
  });

  const remove = (id: string, path: string, name: string) => {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    void attempt(async () => {
      const gone = await bucket.remove([path]);
      if (gone.error) throw new Error(gone.error.message);
      must(await supabase.from('documents').delete().eq('id', id).select('id'));
    });
  };

  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">Documents</h3>
      {canEdit && (
        <label className={`btn btn-secondary ${busy ? 'opacity-40' : 'cursor-pointer'}`}>
          {busy ? 'Please wait…' : 'Upload a file'}
          <input type="file" className="sr-only" accept={ACCEPT} disabled={busy}
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void upload(file); }} />
        </label>
      )}
      {error && <Alert>{error}</Alert>}
      {docs.error && <Alert>{docs.error.message}</Alert>}
      {docs.isPending && <Skeleton />}
      {docs.data?.length === 0 && <p className="text-muted">No documents. PDF, images, Word, Excel, CSV or text, up to 10 MB.</p>}
      <ul className="divide-y divide-line">
        {docs.data?.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-3 py-2.5">
            <button type="button" className="link min-w-0 flex-1 text-left break-all" disabled={busy} onClick={() => void download(d.path, d.name)}>{d.name}</button>
            <span className="text-sm text-muted">{fileSize(d.size)}, {date(d.created_at)}</span>
            {canEdit && <button type="button" className="text-sm text-danger underline" disabled={busy} onClick={() => remove(d.id, d.path, d.name)}>Delete</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
