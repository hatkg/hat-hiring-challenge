import { jsx as _jsx } from "react/jsx-runtime";
export function StatusBadge({ status }) {
    return _jsx("span", { className: `status status-${status}`, children: status });
}
