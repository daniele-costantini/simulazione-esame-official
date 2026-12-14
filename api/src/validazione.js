// Controlli condivisi tra le route

// Da usare con router.param('id', validaId): risponde 400 se l'id non è un intero positivo
function validaId(req, res, next, id) {
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }
    next();
}

// Filtro numerico facoltativo (query string): vale se è assente oppure è un intero
function interoOAssente(valore) {
    return valore === undefined || /^\d+$/.test(valore);
}

// Data nel formato YYYY-MM-DD ed esistente nel calendario (es. 2026-02-31 non è valida)
function dataValida(valore) {
    if (typeof valore !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valore)) {
        return false;
    }
    const data = new Date(valore);
    return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valore;
}

// Controlla il corpo di POST e PUT /corsi: restituisce il messaggio d'errore, oppure null se è valido
function erroreCorso({ titolo, descrizione, categoriaId, durataOre, obbligatorio }) {
    if (typeof titolo !== 'string' || titolo.trim() === '') {
        return 'Il titolo è obbligatorio';
    }
    if (titolo.trim().length > 150) {
        return 'Il titolo può avere al massimo 150 caratteri';
    }
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
        return 'La categoria è obbligatoria';
    }
    if (!Number.isInteger(durataOre) || durataOre <= 0) {
        return 'La durata deve essere un numero intero maggiore di zero';
    }
    if (descrizione !== undefined && descrizione !== null && typeof descrizione !== 'string') {
        return 'Descrizione non valida';
    }
    if (obbligatorio !== undefined && typeof obbligatorio !== 'boolean') {
        return 'obbligatorio deve essere true o false';
    }
    return null;
}

module.exports = { validaId, interoOAssente, dataValida, erroreCorso };
