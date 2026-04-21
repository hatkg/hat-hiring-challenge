import { useEffect, useState } from 'react'
import { api, ApiException } from '../api/client'
import type { PriceTableEntry } from '../api/types'
import { Money } from '../components/Money'

export function PriceTablePage() {
  const [rows, setRows] = useState<PriceTableEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .getPriceTable()
      .then(setRows)
      .catch((e: unknown) => {
        if (e instanceof ApiException) setError(e.message)
        else setError('Erro ao carregar tabela')
      })
  }, [])

  if (error) return <div className="alert error">{error}</div>
  if (!rows) return <p className="muted">Carregando…</p>

  return (
    <div className="card">
      <h1>Tabela de Preços</h1>
      <p className="muted">
        Valores por hora configurados no backend (variável <span className="mono">PRICE_TABLE</span>).
      </p>
      <table>
        <thead>
          <tr>
            <th>Senioridade</th>
            <th>Custo/hora</th>
            <th>Venda/hora</th>
            <th>Margem alvo</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.seniority}>
              <td>
                <strong>{r.seniority}</strong>
              </td>
              <td>
                <Money value={r.costPerHour} />
              </td>
              <td>
                <Money value={r.sellPerHour} />
              </td>
              <td>{r.targetMarginPct}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
