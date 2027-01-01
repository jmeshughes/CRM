import { useState } from 'react';
import { ActionForm, Card, Centred, Field } from '../../app/ui';
import { must, supabase } from '../../lib/supabase';

async function verify(factorId: string, code: string) {
  must(await supabase.auth.mfa.challengeAndVerify({ factorId, code }));
}

const CodeField = () => (
  <Field label="6-digit code" name="code" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" />
);

export function MfaChallenge({ onDone }: { onDone: () => void }) {
  return (
    <Centred>
      <Card title="Two-factor check">
        <ActionForm submit="Verify" action={async (d) => {
          const factors = must(await supabase.auth.mfa.listFactors());
          const factor = factors.totp[0];
          if (!factor) throw new Error('No authenticator is set up.');
          await verify(factor.id, String(d.get('code')));
          onDone();
        }}>
          <CodeField />
        </ActionForm>
        <button type="button" onClick={() => void supabase.auth.signOut()}>Sign out</button>
      </Card>
    </Centred>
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
      const data = must(await supabase.auth.mfa.enroll({ factorType: 'totp' }));
      setFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start set-up.');
    }
  }

  return (
    <Card title="Set up two-factor authentication">
      <p>Your role or organisation requires an authenticator app.</p>
      {!factor && <button type="button" onClick={() => void start()}>Show QR code</button>}
      {error && <p role="alert">{error}</p>}
      {factor && (
        <>
          <img src={factor.qr} alt="QR code for your authenticator app" className="size-48 bg-white p-2" />
          <p className="break-all">Or enter this key: <code>{factor.secret}</code></p>
          <ActionForm submit="Turn on" action={async (d) => {
            await verify(factor.id, String(d.get('code')));
            onDone();
          }}>
            <CodeField />
          </ActionForm>
        </>
      )}
    </Card>
  );
}
