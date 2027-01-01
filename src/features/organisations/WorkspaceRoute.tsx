import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { MfaEnrol } from '../auth/Mfa';
import { useWorkspace } from './queries';

export type WorkspaceData = ReturnType<typeof useWorkspace> & { orgId: string; userId: string };

/** Handles loading, access and two-factor rules before showing a workspace page. */
export function WorkspaceRoute({ userId, hasMfa, onMfa, children }: {
  userId: string; hasMfa: boolean; onMfa: () => void; children: (data: WorkspaceData) => ReactNode;
}) {
  const { orgId = '' } = useParams();
  const data = useWorkspace(orgId, userId, hasMfa);
  if (data.org.isPending) return <div className="h-40 animate-pulse rounded-xl bg-active" />;
  if (data.org.error) return <p role="alert">This workspace is not available. <Link className="link" to="/workspaces">Back to workspaces</Link></p>;
  if (data.blocked) return <MfaEnrol onDone={onMfa} />;
  return children({ ...data, orgId, userId });
}
