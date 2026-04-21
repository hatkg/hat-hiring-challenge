import type {
  ApiError,
  ApplyDiscountInput,
  CreateProposalInput,
  PriceTableEntry,
  Proposal,
  ProposalStatus,
} from './types'

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export class ApiException extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiError,
  ) {
    super(body.message)
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => ({
      error: 'UNKNOWN',
      message: res.statusText,
    }))) as ApiError
    throw new ApiException(res.status, body)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export const api = {
  getPriceTable: (): Promise<PriceTableEntry[]> => request('/price-table'),

  createProposal: (input: CreateProposalInput): Promise<Proposal> =>
    request('/proposals', { method: 'POST', body: JSON.stringify(input) }),

  getProposal: (id: string): Promise<Proposal> => request(`/proposals/${id}`),

  listProposals: (filters: {
    status?: ProposalStatus
    clientName?: string
  }): Promise<Proposal[]> => {
    const qs = new URLSearchParams()
    if (filters.status) qs.set('status', filters.status)
    if (filters.clientName) qs.set('clientName', filters.clientName)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return request(`/proposals${suffix}`)
  },

  applyDiscount: (id: string, input: ApplyDiscountInput): Promise<Proposal> =>
    request(`/proposals/${id}/apply-discount`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
}
