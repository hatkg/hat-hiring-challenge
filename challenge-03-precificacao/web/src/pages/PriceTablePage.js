import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { api, ApiException } from '../api/client';
import { Money } from '../components/Money';
export function PriceTablePage() {
    const [rows, setRows] = useState(null);
    const [error, setError] = useState(null);
    useEffect(() => {
        api
            .getPriceTable()
            .then(setRows)
            .catch((e) => {
            if (e instanceof ApiException)
                setError(e.message);
            else
                setError('Erro ao carregar tabela');
        });
    }, []);
    if (error)
        return _jsx("div", { className: "alert error", children: error });
    if (!rows)
        return _jsx("p", { className: "muted", children: "Carregando\u2026" });
    return (_jsxs("div", { className: "card", children: [_jsx("h1", { children: "Tabela de Pre\u00E7os" }), _jsxs("p", { className: "muted", children: ["Valores por hora configurados no backend (vari\u00E1vel ", _jsx("span", { className: "mono", children: "PRICE_TABLE" }), ")."] }), _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Senioridade" }), _jsx("th", { children: "Custo/hora" }), _jsx("th", { children: "Venda/hora" }), _jsx("th", { children: "Margem alvo" })] }) }), _jsx("tbody", { children: rows.map((r) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("strong", { children: r.seniority }) }), _jsx("td", { children: _jsx(Money, { value: r.costPerHour }) }), _jsx("td", { children: _jsx(Money, { value: r.sellPerHour }) }), _jsxs("td", { children: [r.targetMarginPct, "%"] })] }, r.seniority))) })] })] }));
}
