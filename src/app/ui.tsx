import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { appName } from '../lib/supabase';

export function Mark({ name = appName, small = false }: { name?: string; small?: boolean }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center bg-ink font-semibold text-surface ${small ? 'size-8 rounded-lg text-sm' : 'size-12 rounded-xl text-lg'}`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Centred layout for signed-out and verification screens. */
export function AuthLayout({ title, subtitle, children, footer, embedded = false }: {
  title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; embedded?: boolean;
}) {
  const Tag = embedded ? 'div' : 'main';
  return (
    <Tag className={`flex flex-col items-center justify-center ${embedded ? '' : 'min-h-dvh px-4 py-10'}`}>
      <div className="w-full max-w-[400px]">
        <header className="mb-6 text-center">
          <Mark />
          <h1 className="mt-4 text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
        </header>
        <div className="panel space-y-4 p-6">{children}</div>
        {footer && <div className="mt-5 flex justify-center gap-6 text-sm">{footer}</div>}
      </div>
    </Tag>
  );
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {hint && <p className="text-muted">{hint}</p>}
      <div className="panel mt-3 overflow-hidden">{children}</div>
    </section>
  );
}

export function Field({ label, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input required className="field" {...input} />
    </label>
  );
}

export const Alert = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="text-sm text-danger">{children}</p>
);

/** A form with pending, error and success states. */
export function ActionForm({ submit, action, children }: {
  submit: string;
  action: (data: FormData) => Promise<string | void>;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean }>();
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(undefined);
    try {
      const text = await action(new FormData(event.currentTarget));
      if (text) setMessage({ text, error: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Something went wrong. Try again.', error: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {children}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Please wait…' : submit}</button>
      {message && (message.error
        ? <Alert>{message.text}</Alert>
        : <p role="status" className="rounded-xl bg-canvas p-3 text-sm break-all">{message.text}</p>)}
    </form>
  );
}
