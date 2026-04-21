import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiException } from '../api/client';
import { Money } from '../components/Money';
import { StatusBadge } from '../components/StatusBadge';
const STATUS_OPTIONS = [
    '',
    'APPROVED',
    'PENDING',
    'REJECTED',
    'CANCELLED',
];
export function ProposalListPage() {
    const [proposals, setProposals] = useState([]);
    const [status, setStatus] = useState('');
    const [clientName, setClientName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const load = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await api.listProposals({
                status: status || undefined,
                clientName: clientName || undefined,
            });
            setProposals(data);
        }
        catch (e) {
            if (e instanceof ApiException)
                setError(e.message);
            else
                setError('Erro ao listar propostas');
        }
        finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "card", children: [_jsx("h1", { children: "Propostas" }), _jsxs("div", { className: "grid-2", children: [_jsxs("div", { children: [_jsx("label", { children: "Status" }), _jsx("select", { value: status, onChange: (e) => setStatus(e.target.value), children: STATUS_OPTIONS.map((s) => (_jsx("option", { value: s, children: s || 'Todos' }, s))) })] }), _jsxs("div", { children: [_jsx("label", { children: "Cliente (cont\u00E9m)" }), _jsx("input", { value: clientName, onChange: (e) => setClientName(e.target.value), placeholder: "ex.: Ita\u00FA" })] })] }), _jsxs("div", { className: "actions", children: [_jsx("button", { onClick: load, disabled: loading, children: loading ? 'Buscando…' : 'Filtrar' }), _jsx(Link, { to: "/new", className: "btn", children: "Nova proposta" })] })] }), error && _jsx("div", { className: "alert error", children: error }), _jsx("div", { className: "card", children: proposals.length === 0 ? (_jsx("p", { className: "muted", children: "Nenhuma proposta encontrada." })) : (_jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Cliente" }), _jsx("th", { children: "Status" }), _jsx("th", { children: "Margem" }), _jsx("th", { children: "Venda" }), _jsx("th", { children: "Aprova\u00E7\u00F5es" }), _jsx("th", {})] }) }), _jsx("tbody", { children: proposals.map((p) => (_jsxs("tr", { children: [_jsxs("td", { children: [_jsx("strong", { children: p.clientName }), _jsx("div", { className: "muted", children: p.description })] }), _jsx("td", { children: _jsx(StatusBadge, { status: p.status }) }), _jsxs("td", { children: [p.grossMarginPct, "%"] }), _jsx("td", { children: _jsx(Money, { value: p.totalSell }) }), _jsx("td", { children: p.approvals.length }), _jsx("td", { children: _jsx(Link, { to: `/proposals/${p.id}`, children: "Detalhes \u2192" }) })] }, p.id))) })] })) })] }));
}
