const BASE = '/api';

async function richiesta(metodo, percorso, corpo) {
    const headers = {};
    const token = localStorage.getItem('token');

    if (token) headers.Authorization = `Bearer ${token}`;
    if (corpo !== undefined) headers['Content-Type'] = 'application/json';

    const risposta = await fetch(BASE + percorso, {
        method: metodo,
        headers,
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });

    const dati = risposta.status === 204 ? null : await risposta.json().catch(() => null);

    if (!risposta.ok) {
        const errore = new Error(dati?.errore ?? 'Errore di rete');
        errore.status = risposta.status;
        throw errore;
    }

    return dati;
}

export const api = {
    get: (percorso) => richiesta('GET', percorso),
    post: (percorso, corpo) => richiesta('POST', percorso, corpo),
    put: (percorso, corpo) => richiesta('PUT', percorso, corpo),
    patch: (percorso, corpo) => richiesta('PATCH', percorso, corpo),
    delete: (percorso) => richiesta('DELETE', percorso),
};