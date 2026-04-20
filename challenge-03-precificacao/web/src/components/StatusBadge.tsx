import type { ProposalStatus } from '../api/types'

export function StatusBadge({ status }: { status: ProposalStatus }) {
  return <span className={`status status-${status}`}>{status}</span>
}
