import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { brand } from '../config/brand';

export function Mark({ large = false }: { large?: boolean }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center bg-lime font-extrabold text-navy ${large ? 'size-12 rounded-xl text-xl' : 'size-10 rounded-lg text-lg'}`}>
      {brand.initial}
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
      <div className="w-full max-w-[25rem]">
        <header className="mb-6 text-center text-white">
          <Mark large />
          <h1 className="mt-5 text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-muted-navy">{subtitle}</p>}
        </header>
        <div className="panel space-y-4 p-6">{children}</div>
        {footer && <div className="mt-5 flex justify-center gap-6 text-sm text-white">{footer}</div>}
      </div>
    </Tag>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h1>
        <p className="text-muted">{subtitle}</p>
      </div>
      {action}
    </header>
  );
}

/** A content sheet for screens without a split view. */
export const Page = ({ children }: { children: ReactNode }) => (
  <div className="enter p-2 md:p-4"><div className="sheet mx-auto w-full max-w-[75rem] space-y-7 px-5 py-8 md:px-10">{children}</div></div>
);

export function Panel({ title, hint, action, children, id }: {
  title: string; hint?: string; action?: ReactNode; children: ReactNode; id?: string;
}) {
  return (
    <section id={id} className="panel overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-6 pb-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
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

export const Skeleton = () => <div className="mx-6 mb-6 h-8 animate-pulse rounded-lg bg-active" />;

/** A form with pending, error and success states. */
export function ActionForm({ submit, action, children, compact }: {
  submit: string;
  compact?: boolean;
  action: (data: FormData) => Promise<string | void>;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean }>();
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage(undefined);
    try {
      const text = await action(new FormData(form));
      form.reset(); // avoids saving the same entry twice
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
      <button type="submit" disabled={busy} className={`btn btn-primary ${compact ? 'btn-small' : 'w-full'}`}>{busy ? 'Please wait…' : submit}</button>
      {message && (message.error
        ? <Alert>{message.text}</Alert>
        : <p role="status" className="rounded-lg bg-canvas p-3 text-sm break-all">{message.text}</p>)}
    </form>
  );
}

export const Avatar = ({ name }: { name: string }) => (
  <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-active font-semibold">
    {name.trim().charAt(0).toUpperCase()}
  </span>
);
