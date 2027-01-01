import { useState, type FormEvent, type ReactNode } from 'react';

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-md border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
      <h1 className="text-xl font-semibold">{title}</h1>
      {children}
    </section>
  );
}

export const Centred = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto max-w-sm space-y-4 px-4 py-16">{children}</main>
);

export function Field(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { label, ...input } = props;
  return (
    <label className="block space-y-1">
      <span>{label}</span>
      <input required {...input} />
    </label>
  );
}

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
      setMessage({ text: e instanceof Error ? e.message : 'Something went wrong.', error: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {children}
      <button type="submit" disabled={busy} className="w-full">{busy ? 'Please wait…' : submit}</button>
      {message && (
        <p role={message.error ? 'alert' : 'status'} className={`break-all ${message.error ? 'text-red-700 dark:text-red-400' : ''}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
