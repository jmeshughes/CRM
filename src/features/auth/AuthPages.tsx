import { Link, useNavigate } from 'react-router';
import { ActionForm, AuthLayout, Field } from '../../app/ui';
import { brand } from '../../config/brand';
import { must, supabase } from '../../lib/supabase';

const text = (d: FormData, name: string) => String(d.get(name) ?? '');

export function SignIn() {
  return (
    <AuthLayout title={`Sign in to ${brand.name}`} footer={<><Link className="link" to="/signup">Create an account</Link><Link className="link" to="/forgot">Forgotten password?</Link></>}>
        <ActionForm submit="Sign in" action={async (d) => {
          must(await supabase.auth.signInWithPassword({ email: text(d, 'email'), password: text(d, 'password') }));
        }}>
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field label="Password" name="password" type="password" autoComplete="current-password" />
        </ActionForm>
    </AuthLayout>
  );
}

export function SignUp() {
  return (
    <AuthLayout title="Create your account" footer={<Link className="link" to="/signin">I already have an account</Link>}>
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
    </AuthLayout>
  );
}

export function Forgot() {
  return (
    <AuthLayout title="Reset your password" subtitle="We will email you a link." footer={<Link className="link" to="/signin">Back to sign in</Link>}>
        <ActionForm submit="Send reset link" action={async (d) => {
          must(await supabase.auth.resetPasswordForEmail(text(d, 'email'), { redirectTo: `${location.origin}/reset` }));
          return 'If that address has an account, a reset link is on its way. Open it in this browser.';
        }}>
          <Field label="Email" name="email" type="email" autoComplete="email" />
        </ActionForm>
    </AuthLayout>
  );
}

export function ResetPassword() {
  const navigate = useNavigate();
  return (
    <AuthLayout title="Choose a new password">
        <ActionForm submit="Save password" action={async (d) => {
          must(await supabase.auth.updateUser({ password: text(d, 'password') }));
          navigate('/');
        }}>
          <Field label="New password" name="password" type="password" minLength={12} autoComplete="new-password" />
        </ActionForm>
    </AuthLayout>
  );
}
