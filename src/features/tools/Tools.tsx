import { Link } from 'react-router';
import { QUOTES } from '../../config/features';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';

const GROUPS: readonly (readonly [string, readonly (readonly [string, string, string, string])[]])[] = [
  ['Get new leads', [
    ['forms', '📝', 'Forms', 'Questions you send to a client. Their answers arrive as a lead.'],
    ['booking', '📅', 'Booking link', 'Clients pick a time to meet you. It goes straight in your calendar.'],
  ]],
  ['Save yourself time', [
    ['quick-shots', '✉️', 'Email templates', 'Write an email once, then reuse it with their name filled in.'],
    ['playbooks', '🔁', 'Follow-up plans', 'Set the chasing once, such as call today, email in 2 days. Filead reminds you.'],
    ...(QUOTES ? [['price-list', '🏷️', 'Price list', 'What you sell, ready to drop into a quote.'] as const] : []),
  ]],
  ['See how you’re doing', [
    ['reports', '📊', 'Reports', 'How much is coming in, and from where.'],
    ['graveyard', '🪦', 'Lost deals', 'Why you lose work, and a button to try again.'],
    ['recap', '🗓️', 'Your week', 'What you got done.'],
  ]],
];

export function Tools({ orgId }: WorkspaceData) {
  return (
    <div className="enter mx-auto w-full max-w-[64rem] space-y-7 px-4 py-6 text-white md:px-8">
      <h1 className="text-4xl font-extrabold">Tools</h1>
      {GROUPS.map(([group, items]) => (
        <section key={group} className="space-y-3">
          <h2 className="text-xl font-extrabold">{group}</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {items.map(([path, icon, name, what]) => (
              <li key={path}>
                <Link to={`/o/${orgId}/${path}`} className="block h-full rounded-3xl bg-surface p-5 text-ink transition hover:-translate-y-0.5">
                  <span className="text-3xl">{icon}</span>
                  <b className="mt-2 block text-xl">{name}</b>
                  <span className="text-muted">{what}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
