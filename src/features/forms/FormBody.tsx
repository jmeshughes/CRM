import type { ReactNode } from 'react';
import type { FormField } from './fields';

/** What the client reads and fills in. Shared by the real form and the live preview, so they cannot drift apart. */
const Label = ({ text, optional, children }: { text: string; optional?: boolean; children: ReactNode }) => (
  <label className="block space-y-1.5"><span className="font-semibold">{text}{optional && <span className="font-normal text-muted"> (optional)</span>}</span>{children}</label>
);

export const FormHeading = ({ business, name, intro }: { business: string; name: string; intro: string }) => (
  <header>
    <p className="font-semibold text-muted">{business}</p>
    <h1 className="text-4xl leading-tight font-extrabold break-words">{name}</h1>
    {intro && <p className="mt-2 whitespace-pre-wrap">{intro}</p>}
  </header>
);

export function FormQuestions({ business, fields, privacy_url, personal }: { business: string; fields: FormField[]; privacy_url: string | null; personal: boolean }) {
  return (
    <>
      {!personal && <>
        <div className="flex flex-wrap gap-4 *:min-w-40 *:flex-1">
          <Label text="First name"><input name="first_name" required maxLength={80} autoComplete="given-name" className="field" /></Label>
          <Label text="Last name" optional><input name="last_name" maxLength={80} autoComplete="family-name" className="field" /></Label>
        </div>
        <Label text="Email"><input name="email" type="email" maxLength={254} autoComplete="email" className="field" /></Label>
        <Label text="Phone"><input name="phone" type="tel" maxLength={40} autoComplete="tel" className="field" /></Label>
        <p className="text-sm text-muted">Give us an email address, a phone number or both.</p>
        <Label text="Company" optional><input name="company" maxLength={160} autoComplete="organization" className="field" /></Label>
      </>}
      {fields.map((f) => (
        <Label key={f.id} text={f.label || 'Your question'} optional={!f.required}>
          {f.type === 'long' ? <textarea name={f.id} required={f.required} maxLength={2000} rows={4} className="field h-auto! py-2.5" />
            : f.type === 'choice' ? (
              <select name={f.id} required={f.required} className="field" defaultValue="">
                <option value="">Choose…</option>{f.options?.map((o, i) => <option key={i}>{o}</option>)}
              </select>
            ) : <input name={f.id} required={f.required} maxLength={200} type={f.type === 'phone' ? 'tel' : f.type} className="field" />}
        </Label>
      ))}
      <label className="flex items-start gap-3">
        <input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0 accent-cobalt" />
        <span>I agree to {business} using these details to contact me.</span>
      </label>
      {privacy_url && <p className="text-sm"><a className="underline" href={privacy_url} target="_blank" rel="noreferrer noopener">Privacy notice</a></p>}
    </>
  );
}
