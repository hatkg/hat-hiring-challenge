import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiException } from '../api/client'
import type { ApproverLevel, Proposal } from '../api/types'
import { Money } from '../components/Money'
import { StatusBadge } from '../components/StatusBadge'

const APPROVER_OPTIONS: ApproverLevel[] = [
  'SALES_EXEC',
  'COMMERCIAL_MANAGER',
  'DIRECTOR',
  'CEO',
]

const LIMITS: Record<ApproverLevel, number> = {
  SALES_EXEC: 5,
  COMMERCIAL_MANAGER: 15,
  DIRECTOR: 25,
  CEO: 40,
}

export function ProposalDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [proposal, setProposal] = useState<Proposal | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [approverLevel, setApproverLevel] = useState<ApproverLevel>('COMMERCIAL_MANAGER')
  const [approverName, setApproverName] = useState('')
  const [discount, setDiscount] = useState<number>(5)
  const [submitting, setSubmitting] = useState(false)
  const [discountError, setDiscountError] = useState<string | null>(null)
  const [discountOk, setDiscountOk] = useState(false)

  const load = async () => {
    if (!id) return
    setError(null)
    try {
      const p = await api.getProposal(id)
      setProposal(p)
    } catch (e) {
      if (e instanceof ApiException) setError(e.message)
      else setError('Erro')
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const submitDiscount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setDiscountError(null)
    setDiscountOk(false)
    setSubmitting(true)
    try {
      const updated = await api.applyDiscount(id, {
        approverLevel,
        approverName,
        discount,
      })
      setProposal(updated)
      setDiscountOk(true)
      setApproverName('')
    } catch (err) {
      if (err instanceof ApiException)
        setDiscountError(`[${err.body.error}] ${err.body.message}`)
      else setDiscountError('Erro inesperado')
    } finally {
      setSubmitting(false)
    }
  }

  if (error) return <div className="alert error">{error}</div>
  if (!proposal) return <p className="muted">Carregando…</p>

  const currentAccum = proposal.approvals.reduce((s, a) => s + a.discountApplied, 0)
  const canDiscount =
    proposal.status === 'PENDING' || proposal.status === 'REJECTED'

  return (
    <>
      <div className="card">
        <Link to="/">← voltar</Link>
        <h1 style={{ marginTop: 8 }}>{proposal.clientName}</h1>
        <p className="muted">{proposal.description}</p>
        <div className="row">
          <StatusBadge status={proposal.status} />
          <span>
            Margem: <strong>{proposal.grossMarginPct}%</strong>
          </span>
          <span>
            Custo: <Money value={proposal.totalCost} />
          </span>
          <span>
            Venda: <Money value={proposal.totalSell} />
          </span>
        </div>
        {proposal.alerts.length > 0 && (
          <div className="alert warning" style={{ marginTop: 12 }}>
            {proposal.alerts.join(' · ')}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Breakdown por profissional</h2>
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Senioridade</th>
              <th>Horas</th>
              <th>Custo</th>
              <th>Venda</th>
            </tr>
          </thead>
          <tbody>
            {proposal.breakdown.map((b, i) => (
              <tr key={i}>
                <td>{b.name}</td>
                <td>{b.seniority}</td>
                <td>{b.hours}</td>
                <td>
                  <Money value={b.cost} />
                </td>
                <td>
                  <Money value={b.sell} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>Histórico de aprovações</h2>
        {proposal.approvals.length === 0 ? (
          <p className="muted">Nenhuma aprovação registrada ainda.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Aprovador</th>
                <th>Nível</th>
                <th>Delta</th>
                <th>Acumulado</th>
                <th>Quando</th>
              </tr>
            </thead>
            <tbody>
              {proposal.approvals.map((a) => (
                <tr key={a.id}>
                  <td>{a.approverName}</td>
                  <td>{a.approverLevel}</td>
                  <td>{a.discountApplied}%</td>
                  <td>
                    <strong>{a.accumulatedDiscount}%</strong>
                  </td>
                  <td className="mono">{new Date(a.appliedAt).toLocaleString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <form className="card" onSubmit={submitDiscount}>
        <h2>Aplicar desconto</h2>
        <p className="muted">
          Acumulado atual: <strong>{currentAccum}%</strong> · Limite do nível selecionado:{' '}
          <strong>{LIMITS[approverLevel]}%</strong>
        </p>

        {!canDiscount && (
          <div className="alert warning">
            Descontos só são aceitos em propostas <strong>PENDING</strong> ou{' '}
            <strong>REJECTED</strong>. Status atual: {proposal.status}.
          </div>
        )}
        {discountError && <div className="alert error">{discountError}</div>}
        {discountOk && (
          <div className="alert" style={{ background: 'rgba(16,185,129,0.15)' }}>
            Desconto aplicado com sucesso.
          </div>
        )}

        <div className="grid-2">
          <div className="form-row">
            <label>Nível do aprovador</label>
            <select
              value={approverLevel}
              onChange={(e) => setApproverLevel(e.target.value as ApproverLevel)}
            >
              {APPROVER_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a} (até {LIMITS[a]}%)
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>Nome do aprovador</label>
            <input
              value={approverName}
              onChange={(e) => setApproverName(e.target.value)}
              required
            />
          </div>
        </div>
        <div className="form-row">
          <label>Desconto (%)</label>
          <input
            type="number"
            min={0.01}
            max={100}
            step={0.01}
            value={discount}
            onChange={(e) => setDiscount(Number(e.target.value))}
            required
          />
        </div>
        <button type="submit" disabled={submitting || !canDiscount}>
          {submitting ? 'Aplicando…' : 'Aplicar desconto'}
        </button>
      </form>
    </>
  )
}
