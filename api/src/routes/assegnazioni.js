const router = require('express').Router();
const pool = require('../db');
const { soloReferente, soloDipendente } = require('../middleware/ruolo');

// GET /api/assegnazioni-corsi
// Elenco assegnazioni con filtri opzionali.
// Il dipendente vede solo le proprie, il referente tutte.
// Filtri: ?stato=Assegnato|Completato|Scaduto|Annullato &categoria=<id> &corso=<id>
//         &scadenzaEntro=YYYY-MM-DD &dipendente=<id> (quest'ultimo solo referente)
router.get('/', async (req, res) => {
    const { stato, categoria, corso, scadenzaEntro, dipendente } = req.query;
    const isReferente = req.utente.ruolo === 'Referente Academy';

    // 1. Validazione dei filtri
    const STATI = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];
    if (stato !== undefined && !STATI.includes(stato)) {
        return res.status(400).json({ errore: 'stato non valido' });
    }
    if (categoria !== undefined && !/^\d+$/.test(categoria)) {
        return res.status(400).json({ errore: 'categoria non valida' });
    }
    if (corso !== undefined && !/^\d+$/.test(corso)) {
        return res.status(400).json({ errore: 'corso non valido' });
    }
    if (scadenzaEntro !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(scadenzaEntro)) {
        return res.status(400).json({ errore: 'Formato data non valido (YYYY-MM-DD)' });
    }
    if (dipendente !== undefined) {
        if (!isReferente) {
            return res.status(403).json({ errore: 'Il filtro per dipendente è riservato al referente Academy' });
        }
        if (!/^\d+$/.test(dipendente)) {
            return res.status(400).json({ errore: 'dipendente non valido' });
        }
    }

    // 2. Il dipendente è sempre limitato alle proprie assegnazioni (id dal token, mai dal client)
    const utenteFiltro = isReferente ? (dipendente ?? null) : req.utente.utenteId;

    // 3. Query: i filtri assenti diventano NULL e non restringono il risultato.
    // 'Scaduto' non è salvato: è una assegnazione ancora 'Assegnato' con scadenza passata.
    const { rows } = await pool.query(
        `SELECT a.assegnazione_id       AS "assegnazioneId",
                d.utente_id             AS "utenteId",
                d.nome || ' ' || d.cognome AS "dipendente",
                c.corso_id              AS "corsoId",
                c.titolo                AS "titolo",
                cat.nome                AS "categoria",
                c.durata_ore            AS "durataOre",
                c.obbligatorio          AS "obbligatorio",
                a.data_assegnazione     AS "dataAssegnazione",
                a.data_scadenza         AS "dataScadenza",
                s.stato_effettivo       AS "stato",
                a.data_completamento    AS "dataCompletamento",
                r.nome || ' ' || r.cognome AS "assegnatoDa"
         FROM assegnazioni a
         JOIN utenti d ON d.utente_id = a.utente_id
         JOIN utenti r ON r.utente_id = a.assegnato_da
         JOIN corsi c ON c.corso_id = a.corso_id
         JOIN categorie cat ON cat.categoria_id = c.categoria_id
         CROSS JOIN LATERAL (
             SELECT CASE
                 WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
                 ELSE a.stato
             END AS stato_effettivo
         ) s
         WHERE ($1::INT IS NULL OR a.utente_id = $1::INT)
           AND ($2::VARCHAR IS NULL OR s.stato_effettivo = $2::VARCHAR)
           AND ($3::INT IS NULL OR c.categoria_id = $3::INT)
           AND ($4::INT IS NULL OR a.corso_id = $4::INT)
           AND ($5::DATE IS NULL OR a.data_scadenza <= $5::DATE)
         ORDER BY a.data_scadenza, d.cognome, d.nome`,
        [utenteFiltro, stato ?? null, categoria ?? null, corso ?? null, scadenzaEntro ?? null]
    );

    res.json(rows);
});

// GET /api/assegnazioni-corsi/:id
// Dettaglio di una assegnazione.
// Il dipendente può vedere solo le proprie, il referente tutte.
router.get('/:id', async (req, res) => {
    const { id } = req.params;

    // 1. Validazione
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

    // 2. Query ('Scaduto' è calcolato: ancora 'Assegnato' con scadenza passata)
    const { rows } = await pool.query(
        `SELECT a.assegnazione_id       AS "assegnazioneId",
                d.utente_id             AS "utenteId",
                d.nome || ' ' || d.cognome AS "dipendente",
                c.corso_id              AS "corsoId",
                c.titolo                AS "titolo",
                c.descrizione           AS "descrizione",
                cat.nome                AS "categoria",
                c.durata_ore            AS "durataOre",
                c.obbligatorio          AS "obbligatorio",
                a.data_assegnazione     AS "dataAssegnazione",
                a.data_scadenza         AS "dataScadenza",
                CASE
                    WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
                    ELSE a.stato
                END                     AS "stato",
                a.data_completamento    AS "dataCompletamento",
                r.nome || ' ' || r.cognome AS "assegnatoDa"
         FROM assegnazioni a
         JOIN utenti d ON d.utente_id = a.utente_id
         JOIN utenti r ON r.utente_id = a.assegnato_da
         JOIN corsi c ON c.corso_id = a.corso_id
         JOIN categorie cat ON cat.categoria_id = c.categoria_id
         WHERE a.assegnazione_id = $1`,
        [Number(id)]
    );

    // 3. Assegnazione inesistente
    if (rows.length === 0) {
        return res.status(404).json({ errore: 'Assegnazione non trovata' });
    }

    // 4. Il dipendente può vedere solo le proprie assegnazioni
    if (req.utente.ruolo !== 'Referente Academy' && rows[0].utenteId !== req.utente.utenteId) {
        return res.status(403).json({ errore: 'Non puoi vedere l\'assegnazione di un altro utente' });
    }

    res.json(rows[0]);
});

// POST /api/assegnazioni-corsi
// Assegna un corso a un dipendente (solo referente).
// Body: { "utenteId": 3, "corsoId": 4, "dataScadenza": "2027-03-31" }
// Stato = 'Assegnato' e dataAssegnazione = oggi (default nel DB). Chi assegna arriva dal token.
router.post('/', soloReferente, async (req, res) => {
    const { utenteId, corsoId, dataScadenza } = req.body;

    // 1. Validazione
    if (!Number.isInteger(utenteId) || utenteId <= 0) {
        return res.status(400).json({ errore: 'Il dipendente è obbligatorio' });
    }
    if (!Number.isInteger(corsoId) || corsoId <= 0) {
        return res.status(400).json({ errore: 'Il corso è obbligatorio' });
    }
    if (typeof dataScadenza !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dataScadenza)
        || new Date(dataScadenza).toISOString().slice(0, 10) !== dataScadenza) {
        return res.status(400).json({ errore: 'Data di scadenza non valida (YYYY-MM-DD)' });
    }

    // 2. Il destinatario esiste ed è un dipendente?
    const { rows: utenti } = await pool.query(
        'SELECT ruolo FROM utenti WHERE utente_id = $1',
        [utenteId]
    );
    if (utenti.length === 0) {
        return res.status(404).json({ errore: 'Dipendente non trovato' });
    }
    if (utenti[0].ruolo !== 'Dipendente') {
        return res.status(400).json({ errore: 'Il corso può essere assegnato solo a un dipendente' });
    }

    // 3. Il corso esiste ed è attivo? Un corso non attivo non si assegna.
    const { rows: corsi } = await pool.query(
        'SELECT attivo FROM corsi WHERE corso_id = $1',
        [corsoId]
    );
    if (corsi.length === 0) {
        return res.status(404).json({ errore: 'Corso non trovato' });
    }
    if (!corsi[0].attivo) {
        return res.status(409).json({ errore: 'Il corso non è attivo: non può essere assegnato' });
    }

    try {
        // 4. Inserimento (parametri separati, mai concatenati)
        const { rows } = await pool.query(
            `INSERT INTO assegnazioni (utente_id, corso_id, assegnato_da, data_scadenza)
             VALUES ($1, $2, $3, $4)
             RETURNING assegnazione_id    AS "assegnazioneId",
                       utente_id          AS "utenteId",
                       corso_id           AS "corsoId",
                       data_assegnazione  AS "dataAssegnazione",
                       data_scadenza      AS "dataScadenza",
                       stato              AS "stato"`,
            [utenteId, corsoId, req.utente.utenteId, dataScadenza]
        );

        // 5. 201 Created + l'assegnazione appena creata
        res.status(201).json(rows[0]);
    } catch (err) {
        // 23505 = esiste già una assegnazione non annullata dello stesso corso allo stesso dipendente
        if (err.code === '23505') {
            return res.status(409).json({ errore: 'Il corso è già assegnato a questo dipendente' });
        }
        // 23514 = vincolo CHECK violato (scadenza precedente alla data di assegnazione)
        if (err.code === '23514') {
            return res.status(400).json({ errore: 'La data di scadenza non può essere precedente a oggi' });
        }
        throw err;
    }
});

// PATCH /api/assegnazioni-corsi/:id/annulla
// Il referente annulla una assegnazione ancora 'Assegnato' (solo referente).
// L'assegnazione resta nel database con stato 'Annullato'.
router.patch('/:id/annulla', soloReferente, async (req, res) => {
    const { id } = req.params;

    // 1. Validazione
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

    // 2. L'assegnazione esiste? È ancora in corso?
    const { rows: esistente } = await pool.query(
        'SELECT stato FROM assegnazioni WHERE assegnazione_id = $1',
        [Number(id)]
    );
    if (esistente.length === 0) {
        return res.status(404).json({ errore: 'Assegnazione non trovata' });
    }
    if (esistente[0].stato !== 'Assegnato') {
        return res.status(409).json({ errore: 'Solo le assegnazioni in corso possono essere annullate' });
    }

    // 3. Annullamento. Lo stato nel WHERE evita di annullare una assegnazione appena completata.
    const { rows } = await pool.query(
        `UPDATE assegnazioni
         SET stato = 'Annullato'
         WHERE assegnazione_id = $1 AND stato = 'Assegnato'
         RETURNING assegnazione_id  AS "assegnazioneId",
                   utente_id        AS "utenteId",
                   corso_id         AS "corsoId",
                   stato            AS "stato"`,
        [Number(id)]
    );
    if (rows.length === 0) {
        return res.status(409).json({ errore: 'Solo le assegnazioni in corso possono essere annullate' });
    }

    // 4. 200 + l'assegnazione annullata
    res.json(rows[0]);
});

// PATCH /api/assegnazioni-corsi/:id
// Modifica la scadenza di una assegnazione ancora 'Assegnato' (solo referente).
// Body: { "dataScadenza": "2027-06-30" }
router.patch('/:id', soloReferente, async (req, res) => {
    const { id } = req.params;
    const { dataScadenza } = req.body;

    // 1. Validazione
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }
    if (typeof dataScadenza !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dataScadenza)
        || new Date(dataScadenza).toISOString().slice(0, 10) !== dataScadenza) {
        return res.status(400).json({ errore: 'Data di scadenza non valida (YYYY-MM-DD)' });
    }

    // 2. L'assegnazione esiste? È ancora modificabile?
    const { rows: esistente } = await pool.query(
        'SELECT stato FROM assegnazioni WHERE assegnazione_id = $1',
        [Number(id)]
    );
    if (esistente.length === 0) {
        return res.status(404).json({ errore: 'Assegnazione non trovata' });
    }
    if (esistente[0].stato !== 'Assegnato') {
        return res.status(409).json({ errore: 'Solo le assegnazioni in corso possono essere modificate' });
    }

    try {
        // 3. Aggiornamento. Lo stato nel WHERE evita modifiche se nel frattempo è stata completata o annullata.
        const { rows } = await pool.query(
            `UPDATE assegnazioni
             SET data_scadenza = $2
             WHERE assegnazione_id = $1 AND stato = 'Assegnato'
             RETURNING assegnazione_id    AS "assegnazioneId",
                       utente_id          AS "utenteId",
                       corso_id           AS "corsoId",
                       data_assegnazione  AS "dataAssegnazione",
                       data_scadenza      AS "dataScadenza",
                       stato              AS "stato"`,
            [Number(id), dataScadenza]
        );
        if (rows.length === 0) {
            return res.status(409).json({ errore: 'Solo le assegnazioni in corso possono essere modificate' });
        }

        // 4. 200 + l'assegnazione aggiornata
        res.json(rows[0]);
    } catch (err) {
        // 23514 = vincolo CHECK violato (scadenza precedente alla data di assegnazione)
        if (err.code === '23514') {
            return res.status(400).json({ errore: 'La data di scadenza non può essere precedente alla data di assegnazione' });
        }
        throw err;
    }
});

// PATCH /api/assegnazioni-corsi/:id/completa
// Il dipendente segna come completata una propria assegnazione ancora 'Assegnato'.
// DataCompletamento = oggi. L'utente arriva dal token JWT.
router.patch('/:id/completa', soloDipendente, async (req, res) => {
    const { id } = req.params;
    const utenteId = req.utente.utenteId;

    // 1. Validazione
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

    // 2. L'assegnazione esiste, è sua ed è ancora in corso?
    const { rows: esistente } = await pool.query(
        'SELECT utente_id AS "utenteId", stato FROM assegnazioni WHERE assegnazione_id = $1',
        [Number(id)]
    );
    if (esistente.length === 0) {
        return res.status(404).json({ errore: 'Assegnazione non trovata' });
    }
    if (esistente[0].utenteId !== utenteId) {
        return res.status(403).json({ errore: 'Non puoi completare l\'assegnazione di un altro utente' });
    }
    if (esistente[0].stato !== 'Assegnato') {
        return res.status(409).json({ errore: 'L\'assegnazione non è in corso (già completata o annullata)' });
    }

    // 3. Completamento. Utente e stato nel WHERE proteggono da modifiche simultanee.
    const { rows } = await pool.query(
        `UPDATE assegnazioni
         SET stato = 'Completato',
             data_completamento = CURRENT_DATE
         WHERE assegnazione_id = $1 AND utente_id = $2 AND stato = 'Assegnato'
         RETURNING assegnazione_id      AS "assegnazioneId",
                   stato                AS "stato",
                   data_completamento   AS "dataCompletamento"`,
        [Number(id), utenteId]
    );
    if (rows.length === 0) {
        return res.status(409).json({ errore: 'L\'assegnazione non è in corso (già completata o annullata)' });
    }

    // 4. 200 + l'assegnazione completata
    res.json(rows[0]);
});

module.exports = router;