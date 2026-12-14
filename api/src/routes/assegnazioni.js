const router = require('express').Router();
const pool = require('../db');
const { soloReferente, soloDipendente } = require('../middleware/ruolo');

// GET /api/assegnazioni-corsi
router.get('/', async (req, res) => {
    const { stato, categoria, corso, scadenzaEntro, dipendente } = req.query;
    const isReferente = req.utente.ruolo === 'Referente Academy';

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

    const utenteFiltro = isReferente ? (dipendente ?? null) : req.utente.utenteId;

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
router.get('/:id', async (req, res) => {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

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

    if (rows.length === 0) {
        return res.status(404).json({ errore: 'Assegnazione non trovata' });
    }

    if (req.utente.ruolo !== 'Referente Academy' && rows[0].utenteId !== req.utente.utenteId) {
        return res.status(403).json({ errore: 'Non puoi vedere l\'assegnazione di un altro utente' });
    }

    res.json(rows[0]);
});

// POST /api/assegnazioni-corsi
router.post('/', soloReferente, async (req, res) => {
    const { utenteId, corsoId, dataScadenza } = req.body;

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

        res.status(201).json(rows[0]);
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({ errore: 'Il corso è già assegnato a questo dipendente' });
        }
        if (err.code === '23514') {
            return res.status(400).json({ errore: 'La data di scadenza non può essere precedente a oggi' });
        }
        throw err;
    }
});

// PATCH /api/assegnazioni-corsi/:id/annulla
router.patch('/:id/annulla', soloReferente, async (req, res) => {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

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

    res.json(rows[0]);
});

// PATCH /api/assegnazioni-corsi/:id        modifica data scadenza
router.patch('/:id', soloReferente, async (req, res) => {
    const { id } = req.params;
    const { dataScadenza } = req.body;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }
    if (typeof dataScadenza !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dataScadenza)
        || new Date(dataScadenza).toISOString().slice(0, 10) !== dataScadenza) {
        return res.status(400).json({ errore: 'Data di scadenza non valida (YYYY-MM-DD)' });
    }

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

        res.json(rows[0]);
    } catch (err) {
        if (err.code === '23514') {
            return res.status(400).json({ errore: 'La data di scadenza non può essere precedente alla data di assegnazione' });
        }
        throw err;
    }
});

// PATCH /api/assegnazioni-corsi/:id/completa
router.patch('/:id/completa', soloDipendente, async (req, res) => {
    const { id } = req.params;
    const utenteId = req.utente.utenteId;

    if (!/^\d+$/.test(id)) {
        return res.status(400).json({ errore: 'id non valido' });
    }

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

    res.json(rows[0]);
});

module.exports = router;