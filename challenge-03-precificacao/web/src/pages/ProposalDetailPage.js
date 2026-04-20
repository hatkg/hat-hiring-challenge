import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiException } from '../api/client';
import { Money } from '../components/Money';
import { StatusBadge } from '../components/StatusBadge';
const APPROVER_OPTIONS = [
    'SALES_EXEC',
    'COMMERCIAL_MANAGER',
    'DIRECTOR',
    'CEO',
];
const LIMITS = {
    SALES_EXEC: 5,
    COMMERCIAL_MANAGER: 15,
    DIRECTOR: 25,
    CEO: 40,
};
export function ProposalDetailPage() {
    const { id } = useParams();
    const [proposal, setProposal] = useState(null);
    const [error, setError] = useState(null);
    const [approverLevel, setApproverLevel] = useState('COMMERCIAL_MANAGER');
    const [approverName, setApproverName] = useState('');
    const [discount, setDiscount] = useState(5);
    const [submitting, setSubmitting] = useState(false);
    const [discountError, setDiscountError] = useState(null);
    const [discountOk, setDiscountOk] = useState(false);
    const load = async () => {
        if (!id)
            return;
        setError(null);
        try {
            const p = await api.getProposal(id);
            setProposal(p);
        }
        catch (e) {
            if (e instanceof ApiException)
                setError(e.message);
            else
                setError('Erro');
        }
    };
    useEffect(() => {
        void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);
    const submitDiscount = async (e) => {
        e.preventDefault();
        if (!id)
            return;
        setDiscountError(null);
        setDiscountOk(false);
        setSubmitting(true);
        try {
            const updated = await api.applyDiscount(id, {
                approverLevel,
                approverName,
                discount,
            });
            setProposal(updated);
            setDiscountOk(true);
            setApproverName('');
        }
        catch (err) {
            if (err instanceof ApiException)
                setDiscountError(`[${err.body.error}] ${err.body.message}`);
            else
                setDiscountError('Erro inesperado');
        }
        finally {
            setSubmitting(false);
        }
    };
    if (error)
        return _jsx("div", { className: "alert error", children: error });
    if (!proposal)
        return _jsx("p", { className: "muted", children: "Carregando\u2026" });
    const currentAccum = proposal.approvals.reduce((s, a) => s + a.discountApplied, 0);
    const canDiscount = proposal.status === 'PENDING' || proposal.status === 'REJECTED';
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "card", children: [_jsx(Link, { to: "/", children: "\u2190 voltar" }), _jsx("h1", { style: { marginTop: 8 }, children: proposal.clientName }), _jsx("p", { className: "muted", children: proposal.description }), _jsxs("div", { className: "row", children: [_jsx(StatusBadge, { status: proposal.status }), _jsxs("span", { children: ["Margem: ", _jsxs("strong", { children: [proposal.grossMarginPct, "%"] })] }), _jsxs("span", { children: ["Custo: ", _jsx(Money, { value: proposal.totalCost })] }), _jsxs("span", { children: ["Venda: ", _jsx(Money, { value: proposal.totalSell })] })] }), proposal.alerts.length > 0 && (_jsx("div", { className: "alert warning", style: { marginTop: 12 }, children: proposal.alerts.join(' · ') }))] }), _jsxs("div", { className: "card", children: [_jsx("h2", { children: "Breakdown por profissional" }), _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Nome" }), _jsx("th", { children: "Senioridade" }), _jsx("th", { children: "Horas" }), _jsx("th", { children: "Custo" }), _jsx("th", { children: "Venda" })] }) }), _jsx("tbody", { children: proposal.breakdown.map((b, i) => (_jsxs("tr", { children: [_jsx("td", { children: b.name }), _jsx("td", { children: b.seniority }), _jsx("td", { children: b.hours }), _jsx("td", { children: _jsx(Money, { value: b.cost }) }), _jsx("td", { children: _jsx(Money, { value: b.sell }) })] }, i))) })] })] }), _jsxs("div", { className: "card", children: [_jsx("h2", { children: "Hist\u00F3rico de aprova\u00E7\u00F5es" }), proposal.approvals.length === 0 ? (_jsx("p", { className: "muted", children: "Nenhuma aprova\u00E7\u00E3o registrada ainda." })) : (_jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Aprovador" }), _jsx("th", { children: "N\u00EDvel" }), _jsx("th", { children: "Delta" }), _jsx("th", { children: "Acumulado" }), _jsx("th", { children: "Quando" })] }) }), _jsx("tbody", { children: proposal.approvals.map((a) => (_jsxs("tr", { children: [_jsx("td", { children: a.approverName }), _jsx("td", { children: a.approverLevel }), _jsxs("td", { children: [a.discountApplied, "%"] }), _jsx("td", { children: _jsxs("strong", { children: [a.accumulatedDiscount, "%"] }) }), _jsx("td", { className: "mono", children: new Date(a.appliedAt).toLocaleString('pt-BR') })] }, a.id))) })] }))] }), _jsxs("form", { className: "card", onSubmit: submitDiscount, children: [_jsx("h2", { children: "Aplicar desconto" }), _jsxs("p", { className: "muted", children: ["Acumulado atual: ", _jsxs("strong", { children: [currentAccum, "%"] }), " \u00B7 Limite do n\u00EDvel selecionado:", ' ', _jsxs("strong", { children: [LIMITS[approverLevel], "%"] })] }), !canDiscount && (_jsxs("div", { className: "alert warning", children: ["Descontos s\u00F3 s\u00E3o aceitos em propostas ", _jsx("strong", { children: "PENDING" }), " ou", ' ', _jsx("strong", { children: "REJECTED" }), ". Status atual: ", proposal.status, "."] })), discountError && _jsx("div", { className: "alert error", children: discountError }), discountOk && (_jsx("div", { className: "alert", style: { background: 'rgba(16,185,129,0.15)' }, children: "Desconto aplicado com sucesso." })), _jsxs("div", { className: "grid-2", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "N\u00EDvel do aprovador" }), _jsx("select", { value: approverLevel, onChange: (e) => setApproverLevel(e.target.value), children: APPROVER_OPTIONS.map((a) => (_jsxs("option", { value: a, children: [a, " (at\u00E9 ", LIMITS[a], "%)"] }, a))) })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Nome do aprovador" }), _jsx("input", { value: approverName, onChange: (e) => setApproverName(e.target.value), required: true })] })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Desconto (%)" }), _jsx("input", { type: "number", min: 0.01, max: 100, step: 0.01, value: discount, onChange: (e) => setDiscount(Number(e.target.value)), required: true })] }), _jsx("button", { type: "submit", disabled: submitting || !canDiscount, children: submitting ? 'Aplicando…' : 'Aplicar desconto' })] })] }));
}
