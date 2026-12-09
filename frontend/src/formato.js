// Date in arrivo dal backend: "YYYY-MM-DD" (le colonne DATE restano stringhe).

export function formatData(iso) {
    if (!iso) return '—';
    const [anno, mese, giorno] = iso.slice(0, 10).split('-');
    return `${giorno}/${mese}/${anno}`;
}

// Data di oggi nel formato "YYYY-MM-DD", nel fuso orario locale
export function oggi() {
    const d = new Date();
    const due = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;
}

// "2026-11" -> "novembre 2026"
export function formatMese(aaaamm) {
    const [anno, mese] = aaaamm.split('-').map(Number);
    return new Date(anno, mese - 1, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
}

// Query string dai soli filtri valorizzati: { stato: '', corso: '3' } -> "?corso=3"
export function costruisciQuery(filtri) {
    const q = new URLSearchParams();
    for (const [chiave, valore] of Object.entries(filtri)) {
        if (valore !== '' && valore !== undefined && valore !== null) q.set(chiave, valore);
    }
    const s = q.toString();
    return s ? `?${s}` : '';
}
