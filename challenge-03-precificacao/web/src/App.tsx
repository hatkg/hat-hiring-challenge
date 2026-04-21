import { NavLink, Route, Routes } from 'react-router-dom'
import { CreateProposalPage } from './pages/CreateProposalPage'
import { PriceTablePage } from './pages/PriceTablePage'
import { ProposalDetailPage } from './pages/ProposalDetailPage'
import { ProposalListPage } from './pages/ProposalListPage'

export function App() {
  return (
    <>
      <nav className="topbar">
        <span className="brand">HAT — Precificação</span>
        <NavLink to="/" end>
          Propostas
        </NavLink>
        <NavLink to="/new">Nova Proposta</NavLink>
        <NavLink to="/price-table">Tabela de Preços</NavLink>
      </nav>
      <div className="container">
        <Routes>
          <Route path="/" element={<ProposalListPage />} />
          <Route path="/new" element={<CreateProposalPage />} />
          <Route path="/proposals/:id" element={<ProposalDetailPage />} />
          <Route path="/price-table" element={<PriceTablePage />} />
        </Routes>
      </div>
    </>
  )
}
