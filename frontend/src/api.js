const BASE = '/api';

// La sessione viaggia in un cookie HttpOnly: il browser lo allega da solo alle richieste
// verso la stessa origine, quindi qui non si gestisce nessun token.
async function richiesta(metodo, percorso, corpo) {
    const headers = {};
    if (corpo !== undefined) headers['Content-Type'] = 'application/json';

    const risposta = await fetch(BASE + percorso, {
        method: metodo,
        headers,
        credentials: 'same-origin',
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });

    const dati = risposta.status === 204 ? null : await risposta.json().catch(() => null);

    if (!risposta.ok) {
        // 401 su una richiesta qualsiasi (tranne il login, dove significa "credenziali errate"):
        // la sessione è scaduta, lo segnaliamo all'app che porta l'utente al login
        if (risposta.status === 401 && percorso !== '/utenti/login') {
            window.dispatchEvent(new Event('sessione-scaduta'));
        }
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
