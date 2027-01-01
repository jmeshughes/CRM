import { useState } from 'react';
import { Alert } from '../../app/ui';
import { TYPE_ICONS, TYPES, type Draft, type FieldType, type FormField } from './fields';
import { FormHeading, FormQuestions } from './FormBody';

const blobs = ['bg-lime', 'bg-coral', 'bg-amber', 'bg-mint'];
const kinds = Object.keys(TYPES) as FieldType[];

/** Build the form on the left, watch what the client will see on the right. */
export function FormEditor({ business, isNew, draft, error, onChange, onSave, onCancel }: {
  business: string; isNew: boolean; draft: Draft; error: string; onChange: (draft: Draft) => void; onSave: () => void; onCancel: () => void;
}) {
  const [added, setAdded] = useState('');
  const [peek, setPeek] = useState(false);
  const change = (patch: Partial<Draft>) => onChange({ ...draft, ...patch });
  const changeField = (id: string, patch: Partial<FormField>) => change({ fields: draft.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const move = (i: number, by: number) => {
    const fields = [...draft.fields];
    [fields[i], fields[i + by]] = [fields[i + by]!, fields[i]!];
    change({ fields });
  };
  const add = (type: FieldType) => {
    const id = crypto.randomUUID();
    setAdded(id);
    change({ fields: [...draft.fields, { id, label: '', type, required: false }] });
  };

  return (
    <div className="enter mx-auto w-full max-w-[72rem] space-y-5 px-4 py-6 md:px-8">
      <header className="flex flex-wrap items-center gap-3 text-white">
        <h1 className="flex-1 text-4xl font-extrabold">{isNew ? 'Build your form' : 'Edit your form'}</h1>
        <button type="button" className="btn btn-secondary lg:hidden" aria-pressed={peek} onClick={() => setPeek(!peek)}>{peek ? 'Back to editing' : '👀 Preview'}</button>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className={`space-y-3 ${peek ? 'max-lg:hidden' : ''}`}>
          <section className="panel space-y-3 p-5">
            <input className="field text-2xl font-extrabold" aria-label="Form name" placeholder="Name your form" maxLength={120} value={draft.name} onChange={(e) => change({ name: e.target.value })} />
            <textarea className="field h-auto! py-2.5" aria-label="Introduction" placeholder="Say hello. What is this form for?" rows={2} maxLength={1000} value={draft.intro} onChange={(e) => change({ intro: e.target.value })} />
            <input className="field" type="url" aria-label="Link to your privacy notice" placeholder="Link to your privacy notice (https://…)" maxLength={300} value={draft.privacy_url} onChange={(e) => change({ privacy_url: e.target.value })} />
          </section>
          <p className="px-1 text-muted-navy">Name, email, phone, company and a consent box are added for you.</p>
          {draft.fields.map((f, i) => (
            <fieldset key={f.id} className="panel enter space-y-3 p-4">
              <div className="flex items-center gap-3">
                <span aria-hidden className={`flex size-11 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-navy ${blobs[i % blobs.length]}`}>{i + 1}</span>
                <input className="field font-semibold" aria-label={`Question ${i + 1}`} placeholder="Ask them something…" maxLength={200} autoFocus={f.id === added} value={f.label} onChange={(e) => changeField(f.id, { label: e.target.value })} />
              </div>
              <div role="radiogroup" aria-label={`Answer type for question ${i + 1}`} className="flex flex-wrap gap-1.5">
                {kinds.map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={f.type === k} className={`btn btn-small ${f.type === k ? 'bg-navy text-white dark:bg-white dark:text-navy' : 'btn-secondary'}`} onClick={() => changeField(f.id, { type: k })}>
                    <span aria-hidden>{TYPE_ICONS[k]}</span>{TYPES[k]}
                  </button>
                ))}
              </div>
              {f.type === 'choice' && (
                <textarea className="field h-auto! py-2.5" aria-label={`Choices for question ${i + 1}, one on each line`} placeholder={'Type each choice on its own line'} rows={3} value={(f.options ?? []).join('\n')} onChange={(e) => changeField(f.id, { options: e.target.value.split('\n') })} />
              )}
              <div className="flex flex-wrap items-center gap-1">
                <label className="flex flex-1 items-center gap-2 font-semibold"><input type="checkbox" className="size-5 accent-cobalt" checked={f.required} onChange={(e) => changeField(f.id, { required: e.target.checked })} />Must answer</label>
                <button type="button" className="icon-btn" aria-label={`Move question ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className="icon-btn" aria-label={`Move question ${i + 1} down`} disabled={i === draft.fields.length - 1} onClick={() => move(i, 1)}>↓</button>
                <button type="button" className="icon-btn" aria-label={`Remove question ${i + 1}`} onClick={() => change({ fields: draft.fields.filter((o) => o.id !== f.id) })}>🗑️</button>
              </div>
            </fieldset>
          ))}
          {draft.fields.length < 20 && (
            <section className="space-y-2 rounded-3xl border-2 border-dashed border-dot p-4 text-white">
              <h2 className="font-extrabold">Add a question</h2>
              <div className="flex flex-wrap gap-2">
                {kinds.map((k) => <button key={k} type="button" className="btn btn-secondary btn-small" onClick={() => add(k)}><span aria-hidden>{TYPE_ICONS[k]}</span>{TYPES[k]}</button>)}
              </div>
            </section>
          )}
        </div>
        <aside aria-label="What your client sees" className={`space-y-2 lg:sticky lg:top-4 ${peek ? '' : 'max-lg:hidden'}`}>
          <p className="text-center font-semibold text-muted-navy">👀 What your client sees</p>
          <div className="mx-auto max-w-[23rem] rounded-[2.5rem] bg-night p-2.5">
            <div inert className="sheet max-h-[calc(100dvh-14rem)] space-y-5 overflow-y-auto p-5">
              <FormHeading business={business} name={draft.name || 'Your form'} intro={draft.intro} />
              <div className="space-y-4">
                <FormQuestions business={business} fields={draft.fields} privacy_url={draft.privacy_url || null} personal={false} />
                <span className="btn btn-primary w-full">Send</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-full bg-surface p-2 pl-4 shadow-lg">
        <div className="min-w-0 flex-1">{error ? <Alert>{error}</Alert> : <p className="font-semibold text-muted">{draft.fields.length} {draft.fields.length === 1 ? 'question' : 'questions'}</p>}</div>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={onSave}>Save form</button>
      </div>
    </div>
  );
}
