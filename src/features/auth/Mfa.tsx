import { useState } from 'react';
import { ActionForm, Alert, AuthLayout, Field } from '../../app/ui';
import { brand } from '../../config/brand';
import { must, supabase } from '../../lib/supabase';

async function verify(factorId: string, code: string) {
  must(await supabase.auth.mfa.challengeAndVerify({ factorId, code }));
}

const CodeField = () => (
  <Field label="6-digit code" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6}
    autoComplete="one-time-code" className="field text-center text-2xl tracking-[0.4em] tabular-nums" />
);

const SignOut = () => (
  <button type="button" className="link" onClick={() => void supabase.auth.signOut()}>Sign out</button>
);

export function MfaChallenge({ onDone }: { onDone: () => void }) {
  return (
    <AuthLayout title="Enter your code" subtitle="Open your authenticator app." footer={<SignOut />}>
      <ActionForm submit="Verify" action={async (d) => {
        const factors = must(await supabase.auth.mfa.listFactors());
        const factor = factors.totp[0];
        if (!factor) throw new Error('No authenticator is set up.');
        await verify(factor.id, String(d.get('code')));
        onDone();
      }}>
        <CodeField />
      </ActionForm>
    </AuthLayout>
  );
}

export function MfaEnrol({ onDone }: { onDone: () => void }) {
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string }>();
  const [error, setError] = useState<string>();

  async function start() {
    setError(undefined);
    try {
      // Remove half-finished enrolments first
      const existing = must(await supabase.auth.mfa.listFactors());
      for (const f of existing.all.filter((x) => x.status === 'unverified')) {
        must(await supabase.auth.mfa.unenroll({ factorId: f.id }));
      }
      const data = must(await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: brand.name }));
      setFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start set-up. Try again.');
    }
  }

  return (
    <AuthLayout embedded title="Secure your account" subtitle="Your role needs two-factor authentication.">
      {!factor && (
        <>
          <p>You will need an authenticator app on your phone.</p>
          <button type="button" className="btn btn-primary w-full" onClick={() => void start()}>Show QR code</button>
        </>
      )}
      {error && <Alert>{error}</Alert>}
      {factor && (
        <>
          <img src={factor.qr} alt="QR code for your authenticator app" className="mx-auto size-48" />
          <details className="text-sm">
            <summary className="cursor-pointer text-center font-medium">Can't scan it?</summary>
            <p className="mt-2 rounded-xl bg-canvas p-3 text-center break-all"><code>{factor.secret}</code></p>
          </details>
          <ActionForm submit="Turn on" action={async (d) => {
            await verify(factor.id, String(d.get('code')));
            onDone();
          }}>
            <CodeField />
          </ActionForm>
        </>
      )}
    </AuthLayout>
  );
}
