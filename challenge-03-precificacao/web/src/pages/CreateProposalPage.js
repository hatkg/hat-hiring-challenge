import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiException } from '../api/client';
const SENIORITY_OPTIONS = ['JUNIOR', 'PLENO', 'SENIOR', 'SPECIALIST', 'MANAGER'];
export function CreateProposalPage() {
    const navigate = useNavigate();
    const [clientName, setClientName] = useState('');
    const [description, setDescription] = useState('');
    const [startDate, setStartDate] = useState('2025-02-01');
    const [endDate, setEndDate] = useState('2025-05-31');
    const [professionals, setProfessionals] = useState([
        { name: '', seniority: 'SENIOR', estimatedHours: 100 },
    ]);
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const updateProfessional = (idx, patch) => {
        setProfessionals((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
    };
    const addProfessional = () => {
        setProfessionals((prev) => [
            ...prev,
            { name: '', seniority: 'PLENO', estimatedHours: 40 },
        ]);
    };
    const removeProfessional = (idx) => {
        setProfessionals((prev) => prev.filter((_, i) => i !== idx));
    };
    const submit = async (e) => {
        e.preventDefault();
        setError(null);
        setSubmitting(true);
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
            });
            navigate(`/proposals/${created.id}`);
        }
        catch (err) {
            if (err instanceof ApiException)
                setError(`[${err.body.error}] ${err.body.message}`);
            else
                setError('Erro inesperado');
        }
        finally {
            setSubmitting(false);
        }
    };
    return (_jsxs("form", { className: "card", onSubmit: submit, children: [_jsx("h1", { children: "Nova Proposta" }), error && _jsx("div", { className: "alert error", children: error }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Cliente" }), _jsx("input", { value: clientName, onChange: (e) => setClientName(e.target.value), required: true })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Descri\u00E7\u00E3o" }), _jsx("textarea", { value: description, onChange: (e) => setDescription(e.target.value), rows: 2, required: true })] }), _jsxs("div", { className: "grid-2", children: [_jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Data in\u00EDcio" }), _jsx("input", { type: "date", value: startDate, onChange: (e) => setStartDate(e.target.value), required: true })] }), _jsxs("div", { className: "form-row", children: [_jsx("label", { children: "Data fim" }), _jsx("input", { type: "date", value: endDate, onChange: (e) => setEndDate(e.target.value), required: true })] })] }), _jsx("h2", { children: "Profissionais alocados" }), professionals.map((p, idx) => (_jsxs("div", { className: "row", style: { marginBottom: 12 }, children: [_jsx("input", { style: { flex: 2 }, placeholder: "Nome", value: p.name, onChange: (e) => updateProfessional(idx, { name: e.target.value }), required: true }), _jsx("select", { style: { flex: 1 }, value: p.seniority, onChange: (e) => updateProfessional(idx, { seniority: e.target.value }), children: SENIORITY_OPTIONS.map((s) => (_jsx("option", { children: s }, s))) }), _jsx("input", { style: { flex: 1 }, type: "number", min: 0, placeholder: "Horas", value: p.estimatedHours, onChange: (e) => updateProfessional(idx, { estimatedHours: Number(e.target.value) }) }), professionals.length > 1 && (_jsx("button", { type: "button", className: "remove-btn", onClick: () => removeProfessional(idx), children: "Remover" }))] }, idx))), _jsxs("div", { className: "actions", children: [_jsx("button", { type: "button", className: "secondary", onClick: addProfessional, children: "+ Adicionar profissional" }), _jsx("button", { type: "submit", disabled: submitting, children: submitting ? 'Enviando…' : 'Criar proposta' })] })] }));
}
