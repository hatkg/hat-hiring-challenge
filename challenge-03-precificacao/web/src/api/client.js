const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
export class ApiException extends Error {
    status;
    body;
    constructor(status, body) {
        super(body.message);
        this.status = status;
        this.body = body;
    }
}
async function request(path, init) {
    const res = await fetch(`${BASE}${path}`, {
        headers: { 'Content-Type': 'application/json' },
        ...init,
    });
    if (!res.ok) {
        const body = (await res.json().catch(() => ({
            error: 'UNKNOWN',
            message: res.statusText,
        })));
        throw new ApiException(res.status, body);
    }
    if (res.status === 204)
        return undefined;
    return (await res.json());
}
export const api = {
    getPriceTable: () => request('/price-table'),
    createProposal: (input) => request('/proposals', { method: 'POST', body: JSON.stringify(input) }),
    getProposal: (id) => request(`/proposals/${id}`),
    listProposals: (filters) => {
        const qs = new URLSearchParams();
        if (filters.status)
            qs.set('status', filters.status);
        if (filters.clientName)
            qs.set('clientName', filters.clientName);
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return request(`/proposals${suffix}`);
    },
    applyDiscount: (id, input) => request(`/proposals/${id}/apply-discount`, {
        method: 'POST',
        body: JSON.stringify(input),
    }),
};
