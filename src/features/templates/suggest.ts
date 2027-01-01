export type Template = { use_when: string; stage_id: string | null };
export type Moment = { stageId: string; contacted: boolean; lastOutcome: string | null };

/** The one template that fits where this lead is, or none. An unanswered attempt comes first, then the stage, then "brand new". */
export function suggest<T extends Template>(templates: T[], at: Moment): T | undefined {
  const find = (when: string) => templates.find((t) => t.use_when === when && (when !== 'stage' || t.stage_id === at.stageId));
  if (at.lastOutcome === 'no_reply') return find('no_reply') ?? find('stage');
  return find('stage') ?? (at.contacted ? undefined : find('new'));
}
