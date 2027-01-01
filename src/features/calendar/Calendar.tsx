import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { Link } from 'react-router';
import { Alert, Skeleton } from '../../app/ui';
import { rankOf } from '../../lib/permissions';
import { must, supabase } from '../../lib/supabase';
import { channelFor, type DeckLead } from '../deck/rules';
import { date, todayIn } from '../leads/format';
import { useAction, useLeads } from '../leads/queries';
import type { WorkspaceData } from '../organisations/WorkspaceRoute';
import { shift, visibleDays } from './dates';

type Kind = 'call' | 'email' | 'meeting' | 'task';
type Item = { key: string; id: string; kind: Kind; day: string; time: string; label: string; detail: string; to?: string; movable: boolean };

const KINDS: Record<Kind, { title: string; colour: string; ink: string }> = {
  call: { title: 'Call', colour: 'var(--color-cobalt)', ink: '#fff' },
  email: { title: 'Email', colour: '#8b5cf6', ink: '#fff' },
  meeting: { title: 'Meeting', colour: 'var(--color-lime)', ink: 'var(--color-navy)' },
  task: { title: 'Task', colour: 'var(--color-amber)', ink: 'var(--color-navy)' },
};
const VERB: Record<Kind, string> = { call: 'Call', email: 'Email', meeting: 'Meet', task: '' };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Follow-ups and tasks by day. Drag one to another day to move it. */
export function Calendar(data: WorkspaceData) {
  const { org, orgId, userId, members } = data;
  const { role, timezone } = org.data!;
  const manager = rankOf(role) >= 30;
  const today = todayIn(timezone);
  const [view, setView] = useState<'week' | 'month'>('week');
  const [anchor, setAnchor] = useState(today);
  const [everyone, setEveryone] = useState(false);
  const [over, setOver] = useState('');
  const { rows, isPending, error } = useLeads(data);
  const action = useAction();
  const tasks = useQuery({
    queryKey: ['tasks', orgId, userId, 'calendar'],
    queryFn: async () => must(await supabase.from('tasks').select('*').eq('organisation_id', orgId)
      .is('completed_at', null).not('due_date', 'is', null).order('due_date').limit(1000)),
  });

  const owner = (id: string | null) => (!everyone || id === userId ? '' : members.data?.find((m) => m.user_id === id)?.name ?? 'Unassigned');
  const items: Item[] = [
    ...rows.filter((l) => l.kind === 'open' && l.next_follow_up && (everyone || l.owner_id === userId)).map((l): Item => {
      const contact = { phone: l.contacts?.phone ?? null, email: l.contacts?.email ?? null, follow_up_method: l.follow_up_method, last_contact_type: l.last_contact_type };
      const kind = channelFor(contact as DeckLead) ?? 'call';
      return {
        key: `l${l.id}`, id: l.id, kind, day: l.next_follow_up!, time: l.next_follow_up_time?.slice(0, 5) ?? '',
        label: `${VERB[kind]} ${l.name}`, detail: [l.company, owner(l.owner_id)].filter(Boolean).join(', '),
        to: `/o/${orgId}/leads/${l.id}`, movable: manager || (rankOf(role) >= 20 && l.owner_id === userId),
      };
    }),
    ...(tasks.data ?? []).filter((t) => everyone || t.assignee_id === userId).map((t): Item => ({
      key: `t${t.id}`, id: t.id, kind: 'task', day: t.due_date!, time: '', label: t.title, detail: owner(t.assignee_id),
      to: t.opportunity_id ? `/o/${orgId}/leads/${t.opportunity_id}` : undefined,
      movable: manager || (rankOf(role) >= 20 && t.assignee_id === userId),
    })),
  ].sort((a, b) => a.day.localeCompare(b.day) || (a.time || '99').localeCompare(b.time || '99') || a.label.localeCompare(b.label));

  const overdue = items.filter((i) => i.day < today);
  const days = visibleDays(anchor, view);
  const title = view === 'week' ? `${date(days[0]!)} to ${date(days[6]!)}`
    : new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${anchor}T12:00:00Z`));

  function drop(e: DragEvent, day: string) {
    e.preventDefault();
    setOver('');
    const item = items.find((i) => i.key === e.dataTransfer.getData('text/plain'));
    if (!item?.movable || item.day === day || day < today) return;
    void action.run(item.kind === 'task'
      ? supabase.from('tasks').update({ due_date: day }).eq('id', item.id)
      : supabase.from('opportunities').update({ next_follow_up: day }).eq('id', item.id));
  }

  const entry = (i: Item, small = false) => {
    const late = i.day < today;
    const { colour, ink, title: kind } = KINDS[i.kind];
    const body = (
      <>
        <span className={`block font-extrabold ${small ? 'truncate' : 'leading-tight break-words'}`}>{i.time && `${i.time} `}{i.label}</span>
        {!small && <span className="block text-sm leading-tight break-words opacity-80">{[late ? `${kind}, overdue` : kind, i.detail].filter(Boolean).join(', ')}</span>}
      </>
    );
    const props = {
      draggable: i.movable,
      onDragStart: (e: DragEvent) => e.dataTransfer.setData('text/plain', i.key),
      title: `${i.label}${late ? ' (overdue)' : ''}`,
      className: `block rounded-xl ${small ? 'px-1.5 py-0.5 text-xs' : 'px-3 py-2'} ${i.movable ? 'cursor-grab' : ''}`,
      style: { background: late ? 'var(--color-coral)' : colour, color: late ? 'var(--color-navy)' : ink },
    };
    return i.to ? <Link key={i.key} to={i.to} {...props}>{body}</Link> : <div key={i.key} {...props}>{body}</div>;
  };

  const target = (day: string) => ({
    onDragOver: (e: DragEvent) => { if (day >= today) { e.preventDefault(); setOver(day); } },
    onDragLeave: () => setOver(''),
    onDrop: (e: DragEvent) => drop(e, day),
  });
  const pill = (on: boolean) => `h-10 rounded-full px-4 font-semibold ${on ? 'bg-cobalt text-white' : 'bg-canvas'}`;

  return (
      <section aria-label="Calendar" className="sheet space-y-4 px-4 py-6 md:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button type="button" className="icon-btn" aria-label={`Previous ${view}`} onClick={() => setAnchor(shift(anchor, view, -1))}><ChevronLeft /></button>
            <button type="button" className="icon-btn" aria-label={`Next ${view}`} onClick={() => setAnchor(shift(anchor, view, 1))}><ChevronRight /></button>
            <h2 className="text-2xl font-extrabold">{title}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={pill(false)} onClick={() => setAnchor(today)}>Today</button>
            {(['week', 'month'] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} className={pill(view === v)} onClick={() => setView(v)}>{v === 'week' ? 'Week' : 'Month'}</button>)}
            {manager && <button type="button" aria-pressed={everyone} className={pill(everyone)} onClick={() => setEveryone(!everyone)}>Everyone</button>}
          </div>
        </header>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold" aria-label="Colours">
          {[...Object.values(KINDS), { title: 'Overdue', colour: 'var(--color-coral)' }].map((k) => (
            <li key={k.title} className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-full" style={{ background: k.colour }} />{k.title}</li>
          ))}
        </ul>
        {(error || tasks.error || action.error) && <Alert>{action.error ?? (error ?? tasks.error)!.message}</Alert>}
        {overdue.length > 0 && (
          <section aria-label="Overdue" className="rounded-2xl p-3" style={{ background: 'color-mix(in srgb, var(--color-coral) 16%, var(--color-surface))' }}>
            <h2 className="mb-2 font-extrabold">{overdue.length} overdue.<span className="hidden lg:inline"> Drag one to a new day.</span></h2>
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">{overdue.slice(0, 10).map((i) => entry(i))}</div>
          </section>
        )}
        {isPending || tasks.isPending ? <Skeleton /> : view === 'week' ? (
          <ol className="grid gap-2 lg:grid-cols-7">
            {days.map((day, n) => {
              const list = items.filter((i) => i.day === day);
              return (
                <li key={day} {...target(day)} aria-label={date(day)}
                  className={`min-w-0 rounded-2xl border-2 p-2 lg:min-h-40 ${list.length || day === today ? '' : 'hidden lg:block'} ${over === day ? 'border-cobalt' : day === today ? 'border-lime' : 'border-transparent'} bg-canvas`}>
                  <p className="mb-2 flex items-baseline gap-1.5 px-1"><b>{WEEKDAYS[n]}</b><span className="text-muted">{Number(day.slice(8))}</span>{day === today && <span className="ml-auto rounded-full bg-lime px-2 text-xs font-extrabold text-navy">Today</span>}</p>
                  <div className="space-y-1.5">{list.map((i) => entry(i))}</div>
                  {!list.length && <p className="px-1 text-sm text-muted lg:hidden">Nothing booked.</p>}
                </li>
              );
            })}
          </ol>
        ) : (
          <div>
            <div className="grid grid-cols-7 gap-1 pb-1 text-center text-sm font-semibold">{WEEKDAYS.map((d) => <span key={d}>{d}</span>)}</div>
            <ol className="grid grid-cols-7 gap-1">
              {days.map((day) => {
                const list = items.filter((i) => i.day === day);
                return (
                  <li key={day} {...target(day)} aria-label={`${date(day)}, ${list.length} booked`}
                    className={`min-h-24 min-w-0 rounded-xl border-2 p-1 ${over === day ? 'border-cobalt' : day === today ? 'border-lime' : 'border-transparent'} bg-canvas ${day.slice(0, 7) === anchor.slice(0, 7) ? '' : 'opacity-50'}`}>
                    <button type="button" className="px-1 text-sm font-semibold hover:underline" aria-label={`Open week of ${date(day)}`} onClick={() => { setAnchor(day); setView('week'); }}>{Number(day.slice(8))}</button>
                    <div className="hidden space-y-1 sm:block">
                      {list.slice(0, 3).map((i) => entry(i, true))}
                      {list.length > 3 && <button type="button" className="px-1 text-xs font-semibold underline" onClick={() => { setAnchor(day); setView('week'); }}>{list.length - 3} more</button>}
                    </div>
                    <div className="flex flex-wrap gap-1 px-1 sm:hidden">
                      {list.map((i) => <span key={i.key} className="size-2 rounded-full" style={{ background: i.day < today ? 'var(--color-coral)' : KINDS[i.kind].colour }} />)}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </section>
  );
}
