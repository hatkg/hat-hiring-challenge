import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { NavLink, Route, Routes } from 'react-router-dom';
import { CreateProposalPage } from './pages/CreateProposalPage';
import { PriceTablePage } from './pages/PriceTablePage';
import { ProposalDetailPage } from './pages/ProposalDetailPage';
import { ProposalListPage } from './pages/ProposalListPage';
export function App() {
    return (_jsxs(_Fragment, { children: [_jsxs("nav", { className: "topbar", children: [_jsx("span", { className: "brand", children: "HAT \u2014 Precifica\u00E7\u00E3o" }), _jsx(NavLink, { to: "/", end: true, children: "Propostas" }), _jsx(NavLink, { to: "/new", children: "Nova Proposta" }), _jsx(NavLink, { to: "/price-table", children: "Tabela de Pre\u00E7os" })] }), _jsx("div", { className: "container", children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(ProposalListPage, {}) }), _jsx(Route, { path: "/new", element: _jsx(CreateProposalPage, {}) }), _jsx(Route, { path: "/proposals/:id", element: _jsx(ProposalDetailPage, {}) }), _jsx(Route, { path: "/price-table", element: _jsx(PriceTablePage, {}) })] }) })] }));
}
