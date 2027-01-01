import { Link, useNavigate } from 'react-router';
import { ActionForm, Card, Centred, Field } from '../../app/ui';
import { appName, must, supabase } from '../../lib/supabase';

const text = (d: FormData, name: string) => String(d.get(name) ?? '');

export function SignIn() {
  return (
    <Centred>
      <Card title={`Sign in to ${appName}`}>
        <ActionForm submit="Sign in" action={async (d) => {
          must(await supabase.auth.signInWithPassword({ email: text(d, 'email'), password: text(d, 'password') }));
        }}>
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field label="Password" name="password" type="password" autoComplete="current-password" />
        </ActionForm>
        <p><Link to="/signup">Create an account</Link> · <Link to="/forgot">Forgotten password</Link></p>
      </Card>
    </Centred>
  );
}

export function SignUp() {
  return (
    <Centred>
      <Card title="Create your account">
        <ActionForm submit="Create account" action={async (d) => {
          must(await supabase.auth.signUp({
            email: text(d, 'email'),
            password: text(d, 'password'),
            options: { data: { full_name: text(d, 'name') }, emailRedirectTo: location.origin },
          }));
          return 'Check your email to confirm your address, then sign in.';
        }}>
          <Field label="Full name" name="name" autoComplete="name" maxLength={120} />
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field label="Password (12 characters or more)" name="password" type="password" minLength={12} autoComplete="new-password" />
        </ActionForm>
        <p><Link to="/signin">I already have an account</Link></p>
      </Card>
    </Centred>
  );
}

export function Forgot() {
  return (
    <Centred>
      <Card title="Reset your password">
        <ActionForm submit="Send reset link" action={async (d) => {
          must(await supabase.auth.resetPasswordForEmail(text(d, 'email'), { redirectTo: `${location.origin}/reset` }));
          return 'If that address has an account, a reset link is on its way. Open it in this browser.';
        }}>
          <Field label="Email" name="email" type="email" autoComplete="email" />
        </ActionForm>
        <p><Link to="/signin">Back to sign in</Link></p>
      </Card>
    </Centred>
  );
}

export function ResetPassword() {
  const navigate = useNavigate();
  return (
    <Centred>
      <Card title="Choose a new password">
        <ActionForm submit="Save password" action={async (d) => {
          must(await supabase.auth.updateUser({ password: text(d, 'password') }));
          navigate('/');
        }}>
          <Field label="New password" name="password" type="password" minLength={12} autoComplete="new-password" />
        </ActionForm>
      </Card>
    </Centred>
  );
}
