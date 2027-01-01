import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAction } from '../leads/queries';

type Reaction = { emoji: string; count: number; mine: boolean };
type Comment = { id: number; who: string; body: string; mine: boolean };

/** Emoji and short comments under a win. */
export function Reactions({ activityId, reactions, comments }: { activityId: number; reactions: Reaction[]; comments: Comment[] }) {
  const action = useAction();
  const client = useQueryClient();
  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap gap-2">
        {['👏', '🔥', '🍾'].map((emoji) => {
          const r = reactions.find((x) => x.emoji === emoji);
          return (
            <button key={emoji} type="button" aria-pressed={!!r?.mine} aria-label={`${emoji} ${r?.count ?? 0}`}
              onClick={() => void action.run(supabase.rpc('toggle_cheer', { p_activity: activityId, p_emoji: emoji }))}
              className={`h-11 rounded-full px-4 text-lg font-extrabold text-navy ${r?.mine ? 'bg-lime' : 'bg-[#eef0ff]'}`}>{emoji} {r?.count ?? ''}</button>
          );
        })}
      </div>
      {comments.map((c) => (
        <p key={c.id} className="rounded-2xl bg-canvas px-3 py-2 break-words">
          <b>{c.who}</b> {c.body}
          {c.mine && <button type="button" className="ml-2 text-sm text-muted underline" onClick={() => void action.run(supabase.from('win_comments').delete().eq('id', c.id))}>Delete</button>}
        </p>
      ))}
      <form onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const body = String(new FormData(form).get('body')).trim();
        if (body && await action.run(supabase.rpc('add_comment', { p_activity: activityId, p_body: body }))) { form.reset(); await client.invalidateQueries({ queryKey: ['wins'] }); }
      }}>
        <input name="body" maxLength={200} aria-label="Add a comment" placeholder="Say something nice…" className="field" />
      </form>
      {action.error && <p role="alert" className="text-sm text-danger">{action.error}</p>}
    </div>
  );
}
