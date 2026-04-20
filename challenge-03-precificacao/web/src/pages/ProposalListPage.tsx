import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiException } from '../api/client'
import type { Proposal, ProposalStatus } from '../api/types'
import { Money } from '../components/Money'
import { StatusBadge } from '../components/StatusBadge'

const STATUS_OPTIONS: (ProposalStatus | '')[] = [
  '',
  'APPROVED',
  'PENDING',
  'REJECTED',
  'CANCELLED',
]

export function ProposalListPage() {
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [status, setStatus] = useState<ProposalStatus | ''>('')
  const [clientName, setClientName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.listProposals({
        status: status || undefined,
        clientName: clientName || undefined,
      })
      setProposals(data)
    } catch (e) {
      if (e instanceof ApiException) setError(e.message)
      else setError('Erro ao listar propostas')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <div className="card">
        <h1>Propostas</h1>
        <div className="grid-2">
          <div>
            <label>Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProposalStatus | '')}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s || 'Todos'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Cliente (contém)</label>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="ex.: Itaú"
            />
          </div>
        </div>
        <div className="actions">
          <button onClick={load} disabled={loading}>
            {loading ? 'Buscando…' : 'Filtrar'}
          </button>
          <Link to="/new" className="btn">
            Nova proposta
          </Link>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="card">
        {proposals.length === 0 ? (
          <p className="muted">Nenhuma proposta encontrada.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Status</th>
                <th>Margem</th>
                <th>Venda</th>
                <th>Aprovações</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {proposals.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.clientName}</strong>
                    <div className="muted">{p.description}</div>
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td>{p.grossMarginPct}%</td>
                  <td>
                    <Money value={p.totalSell} />
                  </td>
                  <td>{p.approvals.length}</td>
                  <td>
                    <Link to={`/proposals/${p.id}`}>Detalhes →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
