import { jsx as _jsx } from "react/jsx-runtime";
const fmt = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
});
export function Money({ value }) {
    return _jsx("span", { children: fmt.format(value) });
}
