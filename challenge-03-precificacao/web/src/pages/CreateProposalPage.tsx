import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiException } from '../api/client'
import type { Seniority } from '../api/types'

const SENIORITY_OPTIONS: Seniority[] = ['JUNIOR', 'PLENO', 'SENIOR', 'SPECIALIST', 'MANAGER']

interface ProfessionalRow {
  name: string
  seniority: Seniority
  estimatedHours: number
}

export function CreateProposalPage() {
  const navigate = useNavigate()
  const [clientName, setClientName] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('2025-02-01')
  const [endDate, setEndDate] = useState('2025-05-31')
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([
    { name: '', seniority: 'SENIOR', estimatedHours: 100 },
  ])
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const updateProfessional = (idx: number, patch: Partial<ProfessionalRow>) => {
    setProfessionals((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)))
  }

  const addProfessional = () => {
    setProfessionals((prev) => [
      ...prev,
      { name: '', seniority: 'PLENO', estimatedHours: 40 },
    ])
  }

  const removeProfessional = (idx: number) => {
    setProfessionals((prev) => prev.filter((_, i) => i !== idx))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const created = await api.createProposal({
        clientName,
        description,
        startDate,
        endDate,
        professionals: professionals.map((p) => ({
          name: p.name,
          seniority: p.seniority,
          estimatedHours: Number(p.estimatedHours),
        })),
      })
      navigate(`/proposals/${created.id}`)
    } catch (err) {
      if (err instanceof ApiException) setError(`[${err.body.error}] ${err.body.message}`)
      else setError('Erro inesperado')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h1>Nova Proposta</h1>

      {error && <div className="alert error">{error}</div>}

      <div className="form-row">
        <label>Cliente</label>
        <input value={clientName} onChange={(e) => setClientName(e.target.value)} required />
      </div>

      <div className="form-row">
        <label>Descrição</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          required
        />
      </div>

      <div className="grid-2">
        <div className="form-row">
          <label>Data início</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
        </div>
        <div className="form-row">
          <label>Data fim</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
          />
        </div>
      </div>

      <h2>Profissionais alocados</h2>
      {professionals.map((p, idx) => (
        <div key={idx} className="row" style={{ marginBottom: 12 }}>
          <input
            style={{ flex: 2 }}
            placeholder="Nome"
            value={p.name}
            onChange={(e) => updateProfessional(idx, { name: e.target.value })}
            required
          />
          <select
            style={{ flex: 1 }}
            value={p.seniority}
            onChange={(e) =>
              updateProfessional(idx, { seniority: e.target.value as Seniority })
            }
          >
            {SENIORITY_OPTIONS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            style={{ flex: 1 }}
            type="number"
            min={0}
            placeholder="Horas"
            value={p.estimatedHours}
            onChange={(e) =>
              updateProfessional(idx, { estimatedHours: Number(e.target.value) })
            }
          />
          {professionals.length > 1 && (
            <button
              type="button"
              className="remove-btn"
              onClick={() => removeProfessional(idx)}
            >
              Remover
            </button>
          )}
        </div>
      ))}

      <div className="actions">
        <button type="button" className="secondary" onClick={addProfessional}>
          + Adicionar profissional
        </button>
        <button type="submit" disabled={submitting}>
          {submitting ? 'Enviando…' : 'Criar proposta'}
        </button>
      </div>
    </form>
  )
}
